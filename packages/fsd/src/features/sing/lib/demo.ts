import { signUpRefusal, type LipStatus } from '@looney/domain/karaoke'
import { DEMO_SINGERS, DEMO_SONGS } from './demo-songs'

export type DemoLip = {
    _id: string
    songId: string
    singerName: string
    status: LipStatus
    isMine: boolean
    /** Steps the band has let it stay on stage. */
    liveFor: number
}

/** A session that exists on this phone alone. `lips` are in calling order. */
export type DemoState = {
    lips: DemoLip[]
    feedback: string
    /** The name last sung under. */
    singerName: string
    /** Lips made so far, which numbers the next one and picks its singer. */
    made: number
}

export type DemoAct =
    | { kind: 'sign-up'; songId: string; singerName: string }
    | { kind: 'withdraw'; lipId: string }
    | { kind: 'feedback'; feedback: string }
    /** The band moves on: a song ends, the next singer is called. */
    | { kind: 'step' }

const UP_NEXT = 2
const OTHERS_WAITING = 2
/** The guest's own turn lasts longer, so that it can be looked at. */
const STEPS_LIVE = { mine: 3, others: 1 }

function make(
    state: DemoState,
    lip: Pick<DemoLip, 'songId' | 'singerName' | 'isMine'>,
    status: LipStatus = 'waiting'
): DemoState {
    return {
        ...state,
        made: state.made + 1,
        lips: [
            ...state.lips,
            { ...lip, _id: `demo-${state.made}`, status, liveFor: 0 },
        ],
    }
}

function withAnotherSinger(
    state: DemoState,
    status: LipStatus = 'waiting'
): DemoState {
    // Strides through the songs, so that the queue is not the list's top.
    const song = DEMO_SONGS[(state.made * 7 + 3) % DEMO_SONGS.length]!
    const singerName = DEMO_SINGERS[state.made % DEMO_SINGERS.length]!

    return make(state, { songId: song._id, singerName, isMine: false }, status)
}

export function startDemo(): DemoState {
    const empty: DemoState = { lips: [], feedback: '', singerName: '', made: 0 }

    return (['live', 'up-next', 'waiting', 'waiting'] as const).reduce(
        withAnotherSinger,
        empty
    )
}

const withStatus = (lips: DemoLip[], id: string, status: LipStatus) =>
    lips.map((lip) => (lip._id === id ? { ...lip, status } : lip))

function step(state: DemoState): DemoState {
    let lips = state.lips
    const live = lips.find(({ status }) => status === 'live')

    if (
        live &&
        live.liveFor + 1 < STEPS_LIVE[live.isMine ? 'mine' : 'others']
    ) {
        return {
            ...state,
            lips: lips.map((lip) =>
                lip === live ? { ...lip, liveFor: lip.liveFor + 1 } : lip
            ),
        }
    }

    if (live) {
        lips = withStatus(lips, live._id, 'sung')
    }

    const called = queueOf(lips)[0]

    if (called) {
        lips = withStatus(lips, called._id, 'live')
    }

    for (const lip of lips) {
        const upNext = lips.filter(({ status }) => status === 'up-next')

        if (lip.status === 'waiting' && upNext.length < UP_NEXT) {
            lips = withStatus(lips, lip._id, 'up-next')
        }
    }

    const next = { ...state, lips }
    const othersWaiting = lips.filter(
        ({ status, isMine }) => status === 'waiting' && !isMine
    )

    return othersWaiting.length < OTHERS_WAITING
        ? withAnotherSinger(next)
        : next
}

export function demoReducer(state: DemoState, act: DemoAct): DemoState {
    switch (act.kind) {
        case 'sign-up': {
            const mine = state.lips.filter(({ isMine }) => isMine)
            const singerName = act.singerName.trim()

            if (singerName === '' || signUpRefusal(mine, act.songId)) {
                return state
            }

            return make(
                { ...state, singerName },
                { songId: act.songId, singerName, isMine: true }
            )
        }
        case 'withdraw':
            return {
                ...state,
                lips: state.lips.map((lip) =>
                    lip._id === act.lipId &&
                    lip.isMine &&
                    lip.status === 'waiting'
                        ? { ...lip, status: 'withdrawn' }
                        : lip
                ),
            }
        case 'feedback':
            return { ...state, feedback: act.feedback.trim() }
        case 'step':
            return step(state)
    }
}

/** The lips still to be called, the next one first. */
export function queueOf(lips: readonly DemoLip[]): DemoLip[] {
    return [
        ...lips.filter(({ status }) => status === 'up-next'),
        ...lips.filter(({ status }) => status === 'waiting'),
    ]
}
