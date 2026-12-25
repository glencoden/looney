import { syntheticLog, type ToolLogEvent } from '@looney/domain/stage'
import type { StageBeat, StageState } from '@looney/fsd/features/stage-screen'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { StageOrganization, StageSession } from './feed'
import { CALL_MS, StageController } from './stage-controller'

const NOW = Date.parse('2027-01-15T20:00Z')
const MINUTE = 60_000

const SONGS = [
    { _id: 'a', artist: 'Abba', title: 'One', lyrics: 'One two three' },
    { _id: 'b', artist: 'Blur', title: 'Two', lyrics: 'Four five six' },
] as unknown as Parameters<StageController['setSongs']>[0]

const lip = (id: string, song = SONGS[0]!) =>
    ({
        _id: id,
        singerName: `Singer ${id}`,
        liveAt: NOW,
        song,
    }) as NonNullable<StageSession['live']>

const session = (given: Partial<StageSession> = {}) =>
    ({
        _id: 's1',
        title: 'Karaoke',
        joinCode: 'code',
        startsAt: NOW - MINUTE,
        endedAt: null,
        lyricsResetAt: null,
        live: null,
        ...given,
    }) as StageSession

const organization = (...sessions: StageSession[]) =>
    ({ name: 'Band', sessions }) as StageOrganization

let controller: StageController
let state: StageState
let beat: StageBeat
let log: ToolLogEvent[]
let shown: (string | null)[]

beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
    log = []
    shown = []
    controller = new StageController({
        clock: { now: () => Date.now(), ms: () => Date.now() - NOW },
        record: (event) => log.push(event) - 1,
        recordReplay: () => 0,
        showState: (next) => (state = next),
        showBeat: (next) => (beat = next),
        singUrl: 'https://sing.test',
        version: '1.0.0',
        machineId: 'machine',
        onSessionShown: (sessionId) => shown.push(sessionId),
    })
})
afterEach(() => {
    controller.dispose()
    vi.useRealTimers()
})

function openSession(given: Partial<StageSession> = {}) {
    controller.setPairing('paired')
    controller.setOrganization(organization(session(given)))
    controller.setSession(session(given))
}

function note() {
    for (let part = 0; part < 6; part += 1) {
        controller.receive(Buffer.from([part]), '127.0.0.1')
    }
}

const view = () => state.view.name
const steps = () =>
    log.flatMap((event) =>
        event.kind === 'step' ? [[event.cause, event.place?.word ?? null]] : []
    )

test('from pairing to the join code', () => {
    controller.setPairing('unpaired')
    expect(state.view).toEqual({ name: 'pairing', isKeyRefused: false })

    controller.setPairing('paired')
    expect(view()).toBe('loading')

    controller.setOrganization(organization())
    expect(state.view).toEqual({ name: 'no-session', band: 'Band' })

    openSession()
    expect(shown).toEqual(['s1'])
    expect(state.view).toEqual({
        name: 'home',
        title: 'Karaoke',
        joinUrl: 'https://sing.test/j/code',
    })

    controller.setPairing('refused')
    expect(state.view).toEqual({ name: 'pairing', isKeyRefused: true })
})

test('counts down to the start by itself', () => {
    openSession({ startsAt: NOW + MINUTE })
    expect(view()).toBe('countdown')

    vi.advanceTimersByTime(MINUTE)
    expect(view()).toBe('home')
})

test('announces the singer until the first note', () => {
    openSession()
    controller.setSession(session({ live: lip('l1') }))
    expect(state.view).toMatchObject({ name: 'call', singerName: 'Singer l1' })

    note()
    expect(view()).toBe('lyrics')
    expect(beat).toEqual({
        place: { line: 0, word: 1, syllable: 0 },
        noteCount: 1,
    })
})

test('starting the lyrics over does not announce the singer again', () => {
    openSession()
    controller.setSession(session({ live: lip('l1') }))
    note()
    controller.setSession(session({ live: lip('l1'), lyricsResetAt: NOW }))

    expect(view()).toBe('lyrics')
    expect(beat.place.word).toBe(0)
})

test('announces the singer no longer than a moment', () => {
    openSession()
    controller.setSession(session({ live: lip('l1') }))
    vi.advanceTimersByTime(CALL_MS)

    expect(view()).toBe('lyrics')
})

test('a song already on when the tool starts is not announced', () => {
    openSession({ live: lip('l1') })

    expect(view()).toBe('lyrics')
})

test('returns to the join code after the song, and back with the next note', () => {
    openSession({ live: lip('l1') })
    note()
    vi.advanceTimersByTime(3 * MINUTE + 9999)
    expect(view()).toBe('lyrics')

    vi.advanceTimersByTime(1)
    expect(view()).toBe('home')

    note()
    expect(view()).toBe('lyrics')
    expect(beat.place.word).toBe(2)
})

test('a note on a pause takes a step, and notes past the end none', () => {
    openSession({
        live: lip('l1', { ...SONGS[0]!, lyrics: 'One ○ two○' }),
    })

    const places = Array.from({ length: 5 }, () => {
        note()

        return [beat.place.word, beat.place.syllable]
    })

    expect(places).toEqual([
        [1, 0],
        [2, 0],
        [2, 1],
        [2, 1],
        [2, 1],
    ])
    expect(view()).toBe('lyrics')
    expect(steps().slice(-2)).toEqual([
        ['note', null],
        ['note', null],
    ])
})

test('the same song twice in a row begins again', () => {
    openSession({ live: lip('l1') })
    note()
    controller.setSession(session({ live: lip('l2') }))
    expect(beat.place.word).toBe(0)

    controller.setSession(session())
    expect(view()).toBe('home')
})

test('the board starts the lyrics over, also when the song was taken to be over', () => {
    openSession({ live: lip('l1') })
    note()
    vi.advanceTimersByTime(4 * MINUTE)
    expect(view()).toBe('home')

    controller.setSession(session({ live: lip('l1'), lyricsResetAt: NOW }))
    expect(view()).toBe('lyrics')
    expect(beat.place.word).toBe(0)
    expect(steps()).toEqual([
        ['note', 1],
        ['reset', 0],
    ])
})

test('an update that is about something else leaves the lyrics alone', () => {
    openSession({ live: lip('l1') })
    note()
    controller.setSession(session({ live: lip('l1'), title: 'Renamed' }))

    expect(beat.place.word).toBe(1)
})

test('lyrics corrected during the song keep their place', () => {
    openSession({ live: lip('l1') })
    note()
    controller.setSession(
        session({
            live: lip('l1', { ...SONGS[0]!, lyrics: 'One too three' }),
        })
    )

    expect(state.view).toMatchObject({ lines: [[['One'], ['too'], ['three']]] })
    expect(beat.place.word).toBe(1)
})

test.each<[string, () => void]>([
    ['the page loads again', () => controller.screenLoaded()],
    [
        'the port opens again',
        () =>
            controller.setUdp({
                isListening: true,
                address: '0.0.0.0',
                port: 5555,
                problem: null,
            }),
    ],
    [
        'auto lyrics are turned on again',
        () => {
            controller.setAutoLyrics(false)
            controller.setAutoLyrics(true)
        },
    ],
])('counts the datagrams anew when %s', (_, startOver) => {
    const receive = () => controller.receive(Buffer.from([0]), '127.0.0.1')

    openSession({ live: lip('l1') })
    receive()
    startOver()
    receive()
    receive()
    expect(beat.place.word).toBe(0)

    receive()
    expect(beat.place.word).toBe(1)
})

test('without auto lyrics only the keys move the screen, and turning it on returns to the singer', () => {
    openSession({ live: lip('l1') })
    controller.setSongs(SONGS)
    controller.setAutoLyrics(false)
    note()
    controller.step('next')
    controller.setSession(session({ live: lip('l2') }))
    expect(beat.place.word).toBe(1)

    controller.pickSongByLetter('b')
    expect(state.view).toMatchObject({ title: 'Two', singerName: null })

    controller.setAutoLyrics(true)
    expect(state.view).toMatchObject({ title: 'One' })

    note()
    expect(beat.place.word).toBe(1)
    expect(steps()).toEqual([
        ['key', 1],
        ['note', 1],
    ])
})

test('keys pick songs beside the singer, but never cover the join code', () => {
    openSession()
    controller.setSongs(SONGS)
    controller.pickSongByLetter('b')
    expect(view()).toBe('home')

    controller.setSession(session({ live: lip('l1') }))
    controller.pickSongBeside('next')
    expect(state.view).toMatchObject({ name: 'lyrics', title: 'Two' })
    controller.pickSongBeside('next')
    expect(state.view).toMatchObject({ title: 'Two' })
    controller.pickSongByLetter('A')
    expect(state.view).toMatchObject({ title: 'One' })
})

test('a note without lyrics is recorded as such', () => {
    openSession()
    note()

    expect(steps()).toEqual([['note', null]])
    expect(beat.noteCount).toBe(1)
})

test('shows the session that runs beside one still to start', () => {
    const later = session({
        _id: 's2' as StageSession['_id'],
        startsAt: NOW + MINUTE,
    })

    controller.setPairing('paired')
    controller.setOrganization(organization(session(), later))

    expect(shown).toEqual(['s1'])
})

test('several running sessions are for someone to choose from', () => {
    const [first, second] = [
        session(),
        session({ _id: 's2' as StageSession['_id'], title: 'Upstairs' }),
    ]

    controller.setPairing('paired')
    controller.setOrganization(organization(first, second))
    expect(view()).toBe('choose-session')

    controller.chooseSession('s2')
    controller.setSession(second)
    expect(state.view).toMatchObject({ name: 'home', title: 'Upstairs' })

    controller.setOrganization(organization(second, first))
    expect(state.view).toMatchObject({ title: 'Upstairs' })

    controller.chooseSession(null)
    expect(view()).toBe('choose-session')
    controller.chooseSession('s2')
    expect(view()).toBe('home')
})

test('goes on with the session shown before the tool was started', () => {
    controller.setPairing('paired')
    controller.resumeSession('s2')
    controller.setOrganization(
        organization(session(), session({ _id: 's2' as StageSession['_id'] }))
    )

    expect(shown).toEqual(['s2'])
})

test('a session that ended says so until another opens', () => {
    openSession({ live: lip('l1') })
    controller.setOrganization(organization())
    controller.setSession(session({ endedAt: NOW }))
    expect(state.view).toEqual({ name: 'ended', title: 'Karaoke' })
    expect(controller.hasRunningSession).toBe(false)

    controller.setOrganization(
        organization(session({ _id: 's2' as StageSession['_id'] }))
    )
    expect(shown).toEqual(['s1', 's2'])
})

test('a deleted session leaves the screen, whichever news comes first', () => {
    openSession({ startsAt: NOW + MINUTE })
    controller.setSession(null)
    controller.setOrganization(organization())
    expect(view()).toBe('no-session')

    openSession({ startsAt: NOW + MINUTE })
    controller.setOrganization(organization())
    controller.setSession(null)
    expect(view()).toBe('no-session')
})

test('goes on without a connection', () => {
    openSession({ live: lip('l1') })
    controller.setOnline(true)
    controller.setOnline(false)
    note()

    expect(state.status.isOnline).toBe(false)
    expect(view()).toBe('lyrics')
    expect(beat.place.word).toBe(1)
})

test('a replay shows a log and gives way to a singer', () => {
    openSession()
    controller.startReplay('Clean run', syntheticLog('clean'), 4)
    expect(state.view).toMatchObject({
        name: 'lyrics',
        title: 'Counting Datagrams',
    })

    vi.advanceTimersByTime(1500)
    expect(beat.place).not.toEqual({ line: 0, word: 0, syllable: 0 })
    expect(steps()).toEqual([])

    vi.advanceTimersByTime(MINUTE)
    expect(beat.place.line).toBe(3)

    controller.setSession(session({ live: lip('l1') }))
    expect(state.status.replay).toBeNull()
    expect(state.view).toMatchObject({ name: 'call' })
})
