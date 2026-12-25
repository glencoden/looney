import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api } from '../_generated/api'
import type { Id } from '../_generated/dataModel'
import { expectRefusal } from '../lib/test.setup'
import { MINUTE, seedKaraoke } from './test.setup'

const { addDemo, callLive, moveToQueue, resetLyrics, undoWithdraw, withdraw } =
    api.karaoke.board

const NOW = Date.parse('2027-01-15T20:00Z')

beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW - MINUTE)
})
afterEach(() => vi.useRealTimers())

/** A running session with the waiting lips a, b, c and d. */
async function seedBoard() {
    const band = await seedKaraoke()
    const { t, organizationId, member } = band
    const sessionId = await band.open()
    const lips: Record<string, Id<'lip'>> = {}

    for (const name of ['a', 'b', 'c', 'd']) {
        lips[name] = await band.addDemo(sessionId, name)
    }

    // Every act of a test at `NOW` comes after these.
    vi.setSystemTime(NOW)

    const ids = lips as Record<'a' | 'b' | 'c' | 'd', Id<'lip'>>

    return {
        ...band,
        sessionId,
        lips: ids,
        names: () => band.namesOn(sessionId),
        move: (
            lipId: Id<'lip'>,
            to: 'waiting' | 'up-next',
            beforeLipId: Id<'lip'> | null = null
        ) =>
            member.as.mutation(moveToQueue, {
                organizationId,
                lipId,
                to,
                beforeLipId,
            }),
        call: (lipId: Id<'lip'>, replacesLipId: Id<'lip'> | null = null) =>
            member.as.mutation(callLive, {
                organizationId,
                lipId,
                replacesLipId,
            }),
        act: (
            command: typeof withdraw | typeof undoWithdraw,
            lipId: Id<'lip'>
        ) => member.as.mutation(command, { organizationId, lipId }),
        lip: async (lipId: Id<'lip'>) =>
            (await t.run((ctx) => ctx.db.get(lipId)))!,
    }
}

test('shows everything about a lip', async () => {
    const { readBoard, sessionId, songs } = await seedBoard()

    expect((await readBoard(sessionId)).waiting[0]).toEqual({
        _id: expect.any(String),
        song: {
            _id: songs[0],
            artist: 'Artist',
            title: 'A',
            isFavorite: false,
        },
        singerName: 'a',
        isDemo: true,
        createdAt: expect.any(Number),
        liveAt: null,
    })
})

test('moves within and between the parts of the queue', async () => {
    const { lips, names, move, lip } = await seedBoard()

    await move(lips.d, 'waiting', lips.b)
    expect(await names()).toBe('||adbc')

    await move(lips.c, 'up-next')
    await move(lips.a, 'up-next', lips.c)
    expect(await names()).toBe('|ac|db')
    expect(await lip(lips.a)).toMatchObject({
        upNextAt: expect.any(Number),
    })

    await move(lips.c, 'waiting', lips.b)
    expect(await names()).toBe('|a|dcb')
})

test('two members moving at once both get their way', async () => {
    const { lips, names, move } = await seedBoard()

    // Each from the same view of the queue, a b c d.
    await Promise.all([
        move(lips.a, 'up-next'),
        move(lips.d, 'waiting', lips.b),
    ])
    expect(await names()).toBe('|a|dbc')

    // In front of a lip that someone has just taken away.
    await move(lips.c, 'waiting', lips.a)
    expect(await names()).toBe('|a|dbc')
    await move(lips.c, 'up-next', lips.b)
    expect(await names()).toBe('|ac|db')
})

test('calling the next lip retires the live one by how long it was live', async () => {
    const { lips, names, call, lip } = await seedBoard()

    await call(lips.a)
    vi.setSystemTime(NOW + 3 * MINUTE)
    await call(lips.b, lips.a)
    expect(await lip(lips.a)).toMatchObject({
        status: 'sung',
        liveAt: NOW,
        sungAt: NOW + 3 * MINUTE,
    })

    vi.setSystemTime(NOW + 6 * MINUTE - 1)
    await call(lips.c, lips.b)
    expect(await lip(lips.b)).toMatchObject({
        status: 'no-show',
        noShowAt: NOW + 6 * MINUTE - 1,
    })
    expect(await names()).toBe('c||d')
})

test('two members calling at once do not retire each other’s lip', async () => {
    const { lips, names, call } = await seedBoard()

    await call(lips.a)
    await expectRefusal(call(lips.b), 'QUEUE_CHANGED')
    await call(lips.a)

    expect(await names()).toBe('a||bcd')
})

test('sends the live lip back', async () => {
    const { lips, names, move, call } = await seedBoard()

    await move(lips.b, 'up-next')
    await call(lips.a)
    await move(lips.a, 'up-next', lips.b)
    expect(await names()).toBe('|ab|cd')

    await call(lips.a)
    await move(lips.a, 'waiting', lips.d)
    expect(await names()).toBe('|b|cad')
})

test('undoing a withdrawal puts the lip back where it was', async () => {
    const { lips, names, move, act, lip } = await seedBoard()

    await act(withdraw, lips.b)
    expect(await names()).toBe('||acd')
    expect(await lip(lips.b)).toMatchObject({
        status: 'withdrawn',
        withdrawnAt: NOW,
    })
    await act(undoWithdraw, lips.b)
    expect(await names()).toBe('||abcd')

    await move(lips.b, 'up-next')
    await act(withdraw, lips.b)
    await act(undoWithdraw, lips.b)
    expect(await names()).toBe('|b|acd')
    expect((await lip(lips.b)).withdrawnAt).toBeUndefined()
})

test('a lip signed up meanwhile stands behind the one brought back', async () => {
    const { sessionId, lips, names, act, addDemo } = await seedBoard()

    await act(withdraw, lips.c)
    await act(withdraw, lips.d)
    await addDemo(sessionId, 'e')
    await act(undoWithdraw, lips.d)
    await act(undoWithdraw, lips.c)

    expect(await names()).toBe('||abcde')
})

test('undoing gives a guest no second lip for a song', async () => {
    const { t, sessionId, songs, join, act } = await seedBoard()
    const { guestToken } = await join(sessionId)
    const signUp = () =>
        t.mutation(api.karaoke.guest.addLip, {
            guestToken,
            songId: songs[0]!,
            singerName: 'Ada',
        })
    const lipId = await signUp()

    await act(withdraw, lipId)
    await signUp()

    await expectRefusal(act(undoWithdraw, lipId), 'SONG_ALREADY_CHOSEN')
})

test('refuses a step the lip can no longer take', async () => {
    const { lips, move, call, act } = await seedBoard()

    await act(withdraw, lips.a)
    await expectRefusal(move(lips.a, 'waiting'), 'QUEUE_CHANGED')
    await expectRefusal(call(lips.a), 'QUEUE_CHANGED')
    await expectRefusal(act(withdraw, lips.a), 'QUEUE_CHANGED')
    await expectRefusal(act(undoWithdraw, lips.b), 'QUEUE_CHANGED')

    await call(lips.b)
    await expectRefusal(act(withdraw, lips.b), 'QUEUE_CHANGED')
})

test('a guest’s own withdrawal cannot be undone', async () => {
    const { t, sessionId, songs, join, act, move } = await seedBoard()
    const { guestToken } = await join(sessionId)
    const lipId = await t.mutation(api.karaoke.guest.addLip, {
        guestToken,
        songId: songs[0]!,
        singerName: 'Ada',
    })

    await t.mutation(api.karaoke.guest.withdrawLip, { guestToken, lipId })

    await expectRefusal(act(undoWithdraw, lipId), 'QUEUE_CHANGED')
    await expectRefusal(move(lipId, 'up-next'), 'QUEUE_CHANGED')
})

test('adds a demo lip of any song', async () => {
    const { organizationId, member, sessionId, otherSong, readBoard } =
        await seedBoard()

    await member.as.mutation(addDemo, {
        organizationId,
        sessionId,
        songId: otherSong,
        singerName: ' Host ',
    })
    await expectRefusal(
        member.as.mutation(addDemo, {
            organizationId,
            sessionId,
            songId: otherSong,
            singerName: ' ',
        }),
        'TEXT_REQUIRED'
    )

    expect((await readBoard(sessionId)).waiting.at(-1)).toMatchObject({
        singerName: 'Host',
        song: { title: 'Other' },
        isDemo: true,
    })
})

test('a demo lip takes no song of another organization', async () => {
    const { t, organizationId, member, sessionId } = await seedBoard()
    const { songs } = await seedKaraoke(t, 'other')

    await expectRefusal(
        member.as.mutation(addDemo, {
            organizationId,
            sessionId,
            songId: songs[0]!,
            singerName: 'x',
        }),
        'NOT_FOUND'
    )
})

test('resets the lyrics', async () => {
    const { organizationId, member, sessionId, readBoard } = await seedBoard()

    await member.as.mutation(resetLyrics, { organizationId, sessionId })

    expect((await readBoard(sessionId)).session.lyricsResetAt).toBe(NOW)
})

test('keeps the lips of a song that is archived', async () => {
    const { organizationId, admin, songs, names } = await seedBoard()

    await admin.as.mutation(api.catalog.song.archive, {
        organizationId,
        songId: songs[0]!,
    })

    expect(await names()).toBe('||abcd')
})

test('stands still once the session has ended', async () => {
    const { organizationId, member, sessionId, lips, songs, move, call, act } =
        await seedBoard()

    await act(withdraw, lips.d)
    await member.as.mutation(api.karaoke.session.end, {
        organizationId,
        sessionId,
    })

    for (const command of [
        move(lips.a, 'up-next'),
        call(lips.a),
        act(withdraw, lips.a),
        act(undoWithdraw, lips.d),
        member.as.mutation(resetLyrics, { organizationId, sessionId }),
        member.as.mutation(addDemo, {
            organizationId,
            sessionId,
            songId: songs[0]!,
            singerName: 'x',
        }),
    ]) {
        await expectRefusal(command, 'SESSION_ENDED')
    }
})

test('takes no command from another organization', async () => {
    const { t, sessionId, lips, songs } = await seedBoard()
    const { organizationId, member } = await seedKaraoke(t, 'other')
    const lipId = lips.a

    for (const command of [
        member.as.mutation(moveToQueue, {
            organizationId,
            lipId,
            to: 'up-next',
            beforeLipId: null,
        }),
        member.as.mutation(callLive, {
            organizationId,
            lipId,
            replacesLipId: null,
        }),
        member.as.mutation(withdraw, { organizationId, lipId }),
        member.as.mutation(undoWithdraw, { organizationId, lipId }),
        member.as.mutation(resetLyrics, { organizationId, sessionId }),
        member.as.mutation(addDemo, {
            organizationId,
            sessionId,
            songId: songs[0]!,
            singerName: 'x',
        }),
    ]) {
        await expectRefusal(command, 'NOT_FOUND')
    }
})
