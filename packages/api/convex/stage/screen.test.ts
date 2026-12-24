import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api } from '../_generated/api'
import { expectRefusal } from '../lib/test.setup'
import { HOUR } from '../karaoke/test.setup'
import { seedStage } from './test.setup'

const { readOrganization, readSession, listSongs } = api.stage.screen

const NOW = Date.parse('2027-01-15T20:00Z')

beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
})
afterEach(() => vi.useRealTimers())

test('lists the open sessions by their start', async () => {
    const { t, organizationId, member, stageKey, open } = await seedStage()
    const later = await open({ title: 'Late', startsAt: NOW + HOUR })
    const now = await open()
    const ended = await open({ title: 'Over' })

    await member.as.mutation(api.karaoke.session.end, {
        organizationId,
        sessionId: ended,
    })

    expect(
        (await t.query(readOrganization, { stageKey })).sessions
    ).toMatchObject([{ _id: now }, { _id: later, title: 'Late' }])
})

test('shows the live lip with its lyrics', async () => {
    const { t, organizationId, member, stageKey, open, addDemo } =
        await seedStage()
    const sessionId = await open()
    const read = () => t.query(readSession, { stageKey, sessionId })

    expect(await read()).toMatchObject({
        title: 'Karaoke',
        endedAt: null,
        lyricsResetAt: null,
        live: null,
    })

    const lipId = await addDemo(sessionId, 'Ada')

    expect((await read())!.live).toBeNull()

    await member.as.mutation(api.karaoke.board.callLive, {
        organizationId,
        lipId,
        replacesLipId: null,
    })
    await member.as.mutation(api.karaoke.board.resetLyrics, {
        organizationId,
        sessionId,
    })

    expect(await read()).toMatchObject({
        lyricsResetAt: expect.any(Number),
        live: {
            _id: lipId,
            singerName: 'Ada',
            song: { artist: 'Artist', title: 'A', lyrics: 'La la' },
        },
    })
})

test('gives every song with its lyrics', async () => {
    const { t, stageKey } = await seedStage()
    const songs = await t.query(listSongs, { stageKey })

    expect(songs.map(({ title }) => title)).toEqual([
        ...['A', 'B', 'C', 'D', 'E'],
        'Other',
    ])
    expect(songs[0]).toMatchObject({ lyrics: 'La la' })
})

test('knows nothing of other organizations', async () => {
    const { t, open } = await seedStage()
    const other = await seedStage(t, 'other')
    const sessionId = await open()
    const { stageKey } = other

    expect(await t.query(readSession, { stageKey, sessionId })).toBeNull()
    expect(
        await t.query(readSession, { stageKey, sessionId: 'nonsense' })
    ).toBeNull()
    expect((await t.query(readOrganization, { stageKey })).sessions).toEqual([])
    await expectRefusal(
        t.query(listSongs, { stageKey: 'guessed' }),
        'STAGE_KEY_UNKNOWN'
    )
})
