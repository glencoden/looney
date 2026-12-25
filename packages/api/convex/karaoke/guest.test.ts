import { SESSION_GUEST_LIMIT, SESSION_LIP_LIMIT } from '@looney/domain/karaoke'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api } from '../_generated/api'
import type { Id } from '../_generated/dataModel'
import { expectRefusal } from '../lib/test.setup'
import { HOUR, MINUTE, seedKaraoke } from './test.setup'

const guest = api.karaoke.guest

const NOW = Date.parse('2027-01-15T20:00Z')

beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
})
afterEach(() => vi.useRealTimers())

async function seedGuest(given: { startsAt?: number } = {}) {
    const band = await seedKaraoke()
    const { t, organizationId, member, songs } = band
    const sessionId = await band.open(given)
    const { joinCode, guestToken } = await band.join(sessionId)

    return {
        ...band,
        sessionId,
        joinCode,
        guestToken,
        signUp: (songId: Id<'song'> = songs[0]!, token = guestToken) =>
            t.mutation(guest.addLip, {
                guestToken: token,
                songId,
                singerName: ' Ada ',
            }),
        drop: (lipId: Id<'lip'>, token = guestToken) =>
            t.mutation(guest.withdrawLip, { guestToken: token, lipId }),
        myLips: async () =>
            (await t.query(guest.me, { guestToken })).lips.map(
                ({ song, status }) => `${song.title} ${status}`
            ),
        call: (lipId: Id<'lip'>, replacesLipId: Id<'lip'> | null) =>
            member.as.mutation(api.karaoke.board.callLive, {
                organizationId,
                lipId,
                replacesLipId,
            }),
        end: () =>
            member.as.mutation(api.karaoke.session.end, {
                organizationId,
                sessionId,
            }),
    }
}

test('joins once and resumes with the token', async () => {
    const { t, joinCode, guestToken, open, join } = await seedGuest()
    const other = await join(await open())

    expect(await t.mutation(guest.join, { joinCode, guestToken })).toEqual({
        guestToken,
    })
    expect(
        (
            await t.mutation(guest.join, {
                joinCode,
                guestToken: other.guestToken,
            })
        ).guestToken
    ).not.toBe(other.guestToken)
    await expectRefusal(
        t.mutation(guest.join, { joinCode: 'unknown' }),
        'NOT_FOUND'
    )
})

test('stores no token', async () => {
    const { t, guestToken } = await seedGuest()
    const rows = await t.run((ctx) => ctx.db.query('guest').collect())

    expect(rows).toHaveLength(1)
    expect(JSON.stringify(rows)).not.toContain(guestToken)
})

test('limits how many guests join a session at once', async () => {
    const { t, joinCode } = await seedGuest()

    for (let count = 1; count < 300; count += 1) {
        await t.mutation(guest.join, { joinCode })
    }

    await expectRefusal(t.mutation(guest.join, { joinCode }), 'RATE_LIMITED')
})

test('takes no more guests or lips than a session holds', async () => {
    const { t, organizationId, sessionId, joinCode, songs, signUp } =
        await seedGuest()
    const row = { organizationId, sessionId }

    await t.run(async (ctx) => {
        for (let count = 1; count < SESSION_LIP_LIMIT; count += 1) {
            await ctx.db.insert('lip', {
                ...row,
                songId: songs[1]!,
                singerName: 'x',
                status: 'withdrawn',
                position: count,
                isDemo: false,
                createdAt: NOW,
            })
        }
    })
    await signUp(songs[0])
    await expectRefusal(signUp(songs[2]), 'SESSION_FULL')

    await t.run(async (ctx) => {
        for (let count = 1; count < SESSION_GUEST_LIMIT; count += 1) {
            await ctx.db.insert('guest', {
                ...row,
                tokenHash: `hash ${count}`,
                feedback: '',
            })
        }
    })
    await expectRefusal(t.mutation(guest.join, { joinCode }), 'SESSION_FULL')
})

test('reads by join code only what a guest may see of the session', async () => {
    const { t, organizationId, admin, songs, open, join } = await seedGuest()
    const { joinCode } = await join(
        await open({ startsAt: NOW + HOUR, hideFavorites: true })
    )

    await admin.as.mutation(api.catalog.song.setFavorite, {
        organizationId,
        songId: songs[0]!,
        isFavorite: true,
    })
    const session = await t.query(guest.readSession, { joinCode })

    expect(session).toEqual({
        title: 'Karaoke',
        band: 'band',
        startsAt: NOW + HOUR,
        endedAt: null,
        songs: expect.any(Array),
    })
    expect(session!.songs).toHaveLength(5)
    expect(session!.songs[0]).toEqual({
        _id: songs[0],
        artist: 'Artist',
        title: 'A',
        genre: 'Pop',
        isFavorite: false,
    })
    expect(await t.query(guest.readSession, { joinCode: 'x' })).toBeNull()
    expect(await t.query(guest.readQueue, { joinCode: 'x' })).toBeNull()
})

test('shows favourites unless the session hides them', async () => {
    const { t, organizationId, admin, songs, joinCode } = await seedGuest()

    await admin.as.mutation(api.catalog.song.setFavorite, {
        organizationId,
        songId: songs[0]!,
        isFavorite: true,
    })

    expect(
        (await t.query(guest.readSession, { joinCode }))!.songs[0]
    ).toMatchObject({ isFavorite: true })
})

test('goes on with the songs of a setlist that is archived', async () => {
    const { t, organizationId, admin, setlistId, joinCode, signUp } =
        await seedGuest()

    await admin.as.mutation(api.catalog.setlist.archive, {
        organizationId,
        setlistId,
    })

    expect(
        (await t.query(guest.readSession, { joinCode }))!.songs
    ).toHaveLength(5)
    await signUp()
})

test('signs up, and sees where the lip is in the queue', async () => {
    const { t, member, organizationId, songs, sessionId, ...rest } =
        await seedGuest()
    const { joinCode, guestToken, addDemo, signUp, call, myLips } = rest
    const demo = await addDemo(sessionId, 'x')
    const first = await signUp(songs[1])
    const second = await signUp(songs[2])

    await member.as.mutation(api.karaoke.board.moveToQueue, {
        organizationId,
        lipId: second,
        to: 'up-next',
        beforeLipId: null,
    })
    expect((await t.query(guest.readQueue, { joinCode }))!.lipIds).toEqual([
        second,
        demo,
        first,
    ])

    await call(demo, null)
    vi.setSystemTime(NOW + 5 * MINUTE)
    await call(second, demo)

    expect(await t.query(guest.readQueue, { joinCode })).toEqual({
        lipIds: [first],
        songs: expect.arrayContaining([
            { songId: songs[0], open: 0, sung: 1 },
            { songId: songs[1], open: 1, sung: 0 },
            { songId: songs[2], open: 1, sung: 0 },
        ]),
    })
    expect(await t.query(guest.me, { guestToken })).toEqual({
        feedback: '',
        lips: [
            expect.objectContaining({
                _id: first,
                singerName: 'Ada',
                status: 'waiting',
            }),
            expect.objectContaining({ _id: second, status: 'live' }),
        ],
    })
    expect(await myLips()).toEqual(['B waiting', 'C live'])
})

test('has three open lips at most', async () => {
    const { songs, signUp, drop } = await seedGuest()

    await signUp(songs[0])
    await signUp(songs[1])
    await expectRefusal(signUp(songs[1]), 'SONG_ALREADY_CHOSEN')
    const third = await signUp(songs[2])
    await expectRefusal(signUp(songs[3]), 'LIP_LIMIT_REACHED')

    await drop(third)
    await signUp(songs[2])
})

test('two sign-ups at once do not pass the limit', async () => {
    const { songs, signUp, myLips } = await seedGuest()

    await signUp(songs[0])
    await signUp(songs[1])
    const results = await Promise.allSettled([
        signUp(songs[2]),
        signUp(songs[3]),
    ])

    expect(results.map(({ status }) => status).sort()).toEqual([
        'fulfilled',
        'rejected',
    ])
    expect(await myLips()).toHaveLength(3)
})

test('signs up only for the songs of the setlist', async () => {
    const { t, organizationId, admin, songs, otherSong, signUp } =
        await seedGuest()
    const foreign = await seedKaraoke(t, 'other')

    await expectRefusal(signUp(otherSong), 'NOT_FOUND')
    await expectRefusal(signUp(foreign.songs[0]), 'NOT_FOUND')

    await admin.as.mutation(api.catalog.song.archive, {
        organizationId,
        songId: songs[0]!,
    })
    await expectRefusal(signUp(songs[0]), 'NOT_FOUND')
})

test('signs up only while the session runs', async () => {
    const { signUp, drop, end, t, joinCode, guestToken } = await seedGuest({
        startsAt: NOW + HOUR,
    })

    await expectRefusal(signUp(), 'SESSION_NOT_STARTED')
    vi.setSystemTime(NOW + HOUR)
    const lipId = await signUp()

    await end()
    await expectRefusal(signUp(), 'SESSION_ENDED')
    await expectRefusal(drop(lipId), 'SESSION_ENDED')
    await expectRefusal(t.mutation(guest.join, { joinCode }), 'SESSION_ENDED')

    expect(await t.mutation(guest.join, { joinCode, guestToken })).toEqual({
        guestToken,
    })
    await t.mutation(guest.setFeedback, { guestToken, feedback: ' Wow ' })
    expect((await t.query(guest.me, { guestToken })).feedback).toBe('Wow')
})

test('withdraws only a waiting lip of their own', async () => {
    const { organizationId, member, sessionId, join, signUp, drop } =
        await seedGuest()
    const lipId = await signUp()
    const stranger = await join(sessionId)

    await expectRefusal(drop(lipId, stranger.guestToken), 'NOT_FOUND')

    await member.as.mutation(api.karaoke.board.moveToQueue, {
        organizationId,
        lipId,
        to: 'up-next',
        beforeLipId: null,
    })
    await expectRefusal(drop(lipId), 'QUEUE_CHANGED')
})

test('limits signing up and withdrawing in turn', async () => {
    const { signUp, drop } = await seedGuest()

    for (let count = 0; count < 10; count += 1) {
        await drop(await signUp())
    }

    await expectRefusal(signUp(), 'RATE_LIMITED')
})

test('limits how often a guest rewrites their feedback', async () => {
    const { t, guestToken } = await seedGuest()
    const write = () =>
        t.mutation(guest.setFeedback, { guestToken, feedback: 'Great' })

    for (let count = 0; count < 20; count += 1) {
        await write()
    }

    await expectRefusal(write(), 'RATE_LIMITED')
})

test('refuses texts out of bounds', async () => {
    const { t, songs, guestToken } = await seedGuest()

    await expectRefusal(
        t.mutation(guest.addLip, {
            guestToken,
            songId: songs[0]!,
            singerName: ' ',
        }),
        'TEXT_REQUIRED'
    )
    await expectRefusal(
        t.mutation(guest.setFeedback, {
            guestToken,
            feedback: 'x'.repeat(2001),
        }),
        'TEXT_TOO_LONG'
    )
})

test('an old join link leads to the open sessions', async () => {
    const { t, organizationId, admin, member, joinCode, open, end } =
        await seedGuest()
    const secret = 'old-secret'
    const read = () => t.query(guest.listByLegacySecret, { secret })

    expect(await read()).toBeNull()
    expect(await t.query(guest.listByLegacySecret, { secret: '' })).toBeNull()

    await admin.as.mutation(api.organization.organization.setLegacyJoinSecret, {
        organizationId,
        secret: `https://sing.example.com/start/${secret}`,
    })
    expect(await read()).toEqual([
        { joinCode, title: 'Karaoke', startsAt: expect.any(Number) },
    ])

    await open({ title: 'Late', startsAt: NOW + HOUR })
    expect((await read())!.map(({ title }) => title)).toEqual([
        'Karaoke',
        'Late',
    ])

    await end()
    expect((await read())!.map(({ title }) => title)).toEqual(['Late'])
    await expectRefusal(
        member.as.query(api.organization.organization.getLegacyJoinSecret, {
            organizationId,
        }),
        'ADMIN_ONLY'
    )
})
