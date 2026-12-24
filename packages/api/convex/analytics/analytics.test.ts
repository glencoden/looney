import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api, internal } from '../_generated/api'
import type { Id } from '../_generated/dataModel'
import { HOUR, MINUTE, seedKaraoke } from '../karaoke/test.setup'
import { expectRefusal } from '../lib/test.setup'

const overview = api.analytics.overview.read
const insights = api.analytics.sessionInsights.read
const { board, guest, session } = api.karaoke

const NOW = Date.parse('2027-01-15T20:00Z')
const ALL = { from: null, until: null }

/** The clocks of convex-test differ by a millisecond now and then. */
const about = (ms: number) => expect.closeTo(ms, -2)

beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
})
afterEach(() => vi.useRealTimers())

/** An evening of three guests: one song sung, one no-show, one left waiting. */
async function seedEvening(band: Awaited<ReturnType<typeof seedKaraoke>>) {
    const { t, organizationId, member, songs, open, join, addDemo } = band
    const start = Date.now()
    const sessionId = await open()
    const asMember = { organizationId, sessionId }
    const first = await join(sessionId)
    const second = await join(sessionId)

    await join(sessionId)

    const signUp = (guestToken: string, song: number, singerName: string) =>
        t.mutation(guest.addLip, {
            guestToken,
            songId: songs[song]!,
            singerName,
        })
    const call = (lipId: Id<'lip'>, replacesLipId: Id<'lip'> | null) =>
        member.as.mutation(board.callLive, {
            organizationId,
            lipId,
            replacesLipId,
        })

    const missed = await signUp(first.guestToken, 0, 'Ada')
    const sung = await signUp(first.guestToken, 1, 'Ada')

    await signUp(second.guestToken, 1, 'Bo')
    await t.mutation(guest.withdrawLip, {
        guestToken: second.guestToken,
        lipId: await signUp(second.guestToken, 2, 'Bo'),
    })
    await addDemo(sessionId, 'Demo')
    await t.mutation(guest.setFeedback, {
        guestToken: second.guestToken,
        feedback: 'Loud!',
    })

    vi.setSystemTime(start + 10 * MINUTE)
    await call(missed, null)
    vi.setSystemTime(start + 11 * MINUTE)
    await call(sung, missed)

    return {
        sessionId,
        end: async () => {
            vi.setSystemTime(start + HOUR)
            await member.as.mutation(session.end, asMember)
            await t.finishAllScheduledFunctions(vi.runAllTimers)
        },
    }
}

test('a session counts from its end on, without demo lips', async () => {
    const band = await seedKaraoke()
    const { organizationId, member, songs } = band
    const { sessionId, end } = await seedEvening(band)
    const read = () => member.as.query(overview, { organizationId, ...ALL })

    expect(await read()).toMatchObject({ sessions: 0, songs: [] })
    await end()

    const { songs: perSong, ...sums } = await read()

    expect(sums).toEqual({
        sessions: 1,
        sessionsWithoutSignUps: 0,
        hasMore: false,
        lips: { sung: 1, noShow: 1, notCalled: 1, withdrawn: 1 },
        waits: {
            count: 2,
            totalMs: about(21 * MINUTE),
            longestMs: about(11 * MINUTE),
        },
        signUpsByHalfHour: [3],
        guests: { sessions: 1, joined: 3, signedUp: 2 },
        setlistCount: 1,
        unrequested: [
            expect.objectContaining({ title: 'D', setlists: ['Summer'] }),
            expect.objectContaining({ title: 'E', setlists: ['Summer'] }),
        ],
        perSession: [
            {
                _id: sessionId,
                title: 'Karaoke',
                startsAt: expect.any(Number),
                lips: { sung: 1, noShow: 1, notCalled: 1, withdrawn: 1 },
            },
        ],
    })
    expect(perSong.find(({ _id }) => _id === songs[1])).toEqual({
        _id: songs[1],
        artist: 'Artist',
        title: 'B',
        genre: 'Pop',
        isArchived: false,
        lips: { sung: 1, noShow: 0, notCalled: 1, withdrawn: 0 },
    })
})

test('a period holds the sessions that started in it', async () => {
    const band = await seedKaraoke()
    const { t, organizationId, member } = band

    await (await seedEvening(band)).end()

    const { startsAt } = (await t.run((ctx) =>
        ctx.db.query('session').first()
    ))!
    const sessionsIn = async (from: number | null, until: number | null) =>
        (await member.as.query(overview, { organizationId, from, until }))
            .sessions

    expect(await sessionsIn(startsAt, startsAt + 1)).toBe(1)
    expect(await sessionsIn(startsAt + 1, null)).toBe(0)
    expect(await sessionsIn(null, startsAt)).toBe(0)
})

test('an archived song keeps its count and is no longer on offer', async () => {
    const band = await seedKaraoke()
    const { organizationId, admin, member, songs } = band

    await (await seedEvening(band)).end()

    for (const songId of [songs[0]!, songs[4]!]) {
        await admin.as.mutation(api.catalog.song.archive, {
            organizationId,
            songId,
        })
    }

    const read = await member.as.query(overview, { organizationId, ...ALL })

    expect(read.songs.find(({ _id }) => _id === songs[0])).toMatchObject({
        isArchived: true,
        lips: { noShow: 1 },
    })
    expect(read.unrequested.map(({ title }) => title)).toEqual(['D'])
})

test('tells a session once it has ended', async () => {
    const band = await seedKaraoke()
    const { organizationId, member } = band
    const { sessionId, end } = await seedEvening(band)
    const read = () => member.as.query(insights, { organizationId, sessionId })

    expect(await read()).toBeNull()
    await end()

    const told = (await read())!

    expect(told).toMatchObject({
        title: 'Karaoke',
        lips: { sung: 1, noShow: 1, notCalled: 1, withdrawn: 1 },
        guests: { joined: 3, signedUp: 2 },
        called: [
            {
                song: { title: 'A' },
                singerName: 'Ada',
                isNoShow: true,
                waitMs: about(10 * MINUTE),
            },
            {
                song: { title: 'B' },
                singerName: 'Ada',
                isNoShow: false,
                waitMs: about(11 * MINUTE),
            },
        ],
        feedback: [{ text: 'Loud!' }],
    })
    expect(told.signUpTimes).toHaveLength(3)
})

test('answers only the members of the organization', async () => {
    const band = await seedKaraoke()
    const other = await seedKaraoke(band.t, 'other')
    const { sessionId, end } = await seedEvening(band)
    const { organizationId } = other

    await end()

    await expectRefusal(
        other.member.as.query(overview, {
            organizationId: band.organizationId,
            ...ALL,
        }),
        'NOT_FOUND'
    )
    await expectRefusal(
        other.member.as.query(insights, {
            organizationId: band.organizationId,
            sessionId,
        }),
        'NOT_FOUND'
    )
    expect(
        await other.member.as.query(insights, { organizationId, sessionId })
    ).toBeNull()
    expect(
        await other.member.as.query(insights, {
            organizationId,
            sessionId: 'x',
        })
    ).toBeNull()
    expect(
        await other.member.as.query(overview, { organizationId, ...ALL })
    ).toMatchObject({ sessions: 0, perSession: [], unrequested: [] })
})

test('writes the digests of past sessions again without doubling them', async () => {
    const band = await seedKaraoke()
    const { t, organizationId, member, open } = band

    await (await seedEvening(band)).end()
    await (await seedEvening(band)).end()
    await open()
    await t.run(async (ctx) => {
        const first = (await ctx.db.query('session').first())!

        await ctx.db.patch(first._id, { legacyId: 'old' })
        await ctx.db.delete((await ctx.db.query('session_digest').first())!._id)
    })

    let cursor: string | null = null
    let written = 0

    for (let isDone = false; !isDone;) {
        const page: {
            written: number
            isDone: boolean
            continueCursor: string
        } = await t.mutation(internal.analytics.sessionDigest.backfill, {
            organizationSlug: 'band',
            paginationOpts: { numItems: 1, cursor },
        })

        written += page.written
        isDone = page.isDone
        cursor = page.continueCursor
    }

    expect(written).toBe(2)
    expect(
        await member.as.query(overview, { organizationId, ...ALL })
    ).toMatchObject({
        sessions: 2,
        lips: { sung: 2, withdrawn: 2 },
        // The old product's session came without guests.
        guests: { sessions: 1, joined: 3 },
    })
    expect(
        await t.query(internal.analytics.sessionDigest.sumImported, {
            organizationSlug: 'band',
        })
    ).toEqual({
        sessions: 1,
        lips: { sung: 1, noShow: 1, notCalled: 1, withdrawn: 1 },
    })
})
