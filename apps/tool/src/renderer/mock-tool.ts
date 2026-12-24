import {
    playStep,
    resetLyrics,
    startLyrics,
    syntheticLog,
    type StepDirection,
} from '@looney/domain/stage'
import type {
    StageBeat,
    StageState,
    StageTool,
    StageView,
} from '@looney/fsd/features/stage-screen'

const params = new URLSearchParams(location.search)
const joinUrl = 'http://localhost:3001/j/0123456789abcdef0123'
const title = params.get('title') ?? 'Summer party at the harbour'

const song = syntheticLog('clean').find((entry) => entry.kind === 'song')!.song!
let play = startLyrics(
    params.get('lyrics')?.replaceAll('|', '\n') ?? song.lyrics
)

const VIEWS: Record<StageView['name'], StageView> = {
    loading: { name: 'loading' },
    pairing: { name: 'pairing', isKeyRefused: params.has('refused') },
    'no-session': { name: 'no-session', band: 'Looneytunez' },
    'choose-session': {
        name: 'choose-session',
        band: 'Looneytunez',
        sessions: [title, 'Late show', 'After hours in the small hall'].map(
            (name, index) => ({
                _id: name,
                title: name,
                startsAt: Date.now() + index * 3_600_000,
            })
        ),
    },
    countdown: {
        name: 'countdown',
        title,
        startsAt: Date.now() + Number(params.get('in') ?? 754) * 1000,
        joinUrl,
    },
    home: { name: 'home', title, joinUrl },
    call: {
        name: 'call',
        singerName: params.get('singer') ?? 'Bernadette',
        artist: song.artist,
        title: params.get('song') ?? song.title,
    },
    lyrics: {
        name: 'lyrics',
        id: 'mock',
        singerName: params.get('singer') ?? 'Bernadette',
        artist: song.artist,
        title: params.get('song') ?? song.title,
        lines: play.lines,
        joinUrl,
    },
    ended: { name: 'ended', title },
}

/**
 * For looking at the screens in a browser: `?view=lyrics` and so on, moved by
 * the arrow keys.
 */
export function createMockTool(): StageTool {
    const stateListeners = new Set<(state: StageState) => void>()
    const beatListeners = new Set<(beat: StageBeat) => void>()
    let noteCount = 0
    let state: StageState = {
        view:
            VIEWS[(params.get('view') ?? 'home') as StageView['name']] ??
            VIEWS.home,
        status: {
            version: '0.0.0',
            machineId: 'mock-machine',
            band: 'Looneytunez',
            isOnline: !params.has('offline'),
            isAutoLyrics: true,
            isFullScreen: false,
            canChooseSession: true,
            udp: {
                isListening: !params.has('taken'),
                address: '0.0.0.0',
                port: 5555,
                problem: params.has('taken') ? 'bind EADDRINUSE' : null,
            },
            replay: null,
        },
    }

    function show(view: StageView, status = state.status) {
        state = { view, status }
        stateListeners.forEach((listener) => listener(state))
    }

    function beat() {
        beatListeners.forEach((listener) =>
            listener({ place: play.place, noteCount })
        )
    }

    function step(direction: StepDirection) {
        noteCount += 1
        play = playStep(play, direction, Date.now()).play
        beat()
    }

    return {
        onState: (listener) => {
            stateListeners.add(listener)
            listener(state)

            return () => stateListeners.delete(listener)
        },
        onBeat: (listener) => {
            beatListeners.add(listener)
            listener({ place: play.place, noteCount })

            return () => beatListeners.delete(listener)
        },
        pair: async () => false,
        unpair: () => show(VIEWS.pairing),
        chooseSession: (sessionId) =>
            show(sessionId ? VIEWS.home : VIEWS['choose-session']),
        step,
        pickSongByLetter: () => {},
        pickSongBeside: () => {},
        resetLyrics: () => {
            play = resetLyrics(play)
            beat()
        },
        setAutoLyrics: (isAutoLyrics) =>
            show(state.view, { ...state.status, isAutoLyrics }),
        toggleFullScreen: () =>
            show(state.view, {
                ...state.status,
                isFullScreen: !state.status.isFullScreen,
            }),
        listenAt: async () => false,
    }
}
