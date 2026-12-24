import { isLipOpen, type LipStatus } from '@looney/domain/karaoke'

export type MyLip = {
    _id: string
    song: { _id: string; artist: string; title: string }
    singerName: string
    status: LipStatus
    /** Signed up on the phone, not yet confirmed by the server. */
    isPending: boolean
}

/** Where a lip of the guest stands. `ahead` counts the lips called before it. */
export type Standing =
    | { kind: 'sending' }
    | { kind: 'waiting' | 'up-next'; ahead: number | null }
    | { kind: 'live' | 'sung' | 'no-show' | 'withdrawn' }

export type StandingLip = MyLip & { standing: Standing }

const URGENCY: Record<Standing['kind'], number> = {
    live: 0,
    'up-next': 1,
    waiting: 2,
    sending: 3,
    sung: 4,
    'no-show': 4,
    withdrawn: 4,
}

function standingOf(lip: MyLip, queue: readonly string[]): Standing {
    if (lip.isPending) {
        return { kind: 'sending' }
    }

    if (lip.status === 'waiting' || lip.status === 'up-next') {
        const index = queue.indexOf(lip._id)

        return { kind: lip.status, ahead: index === -1 ? null : index }
    }

    return { kind: lip.status }
}

/**
 * The guest's lips as they concern them: the one on stage first, then those
 * to come in calling order, then what is over, latest first. `queue` holds the
 * ids of the lips still to be called, the next one first.
 */
export function standings(
    lips: readonly MyLip[],
    queue: readonly string[]
): StandingLip[] {
    return lips
        .map((lip, index) => ({
            lip: { ...lip, standing: standingOf(lip, queue) },
            index,
        }))
        .sort((a, b) => {
            const byUrgency =
                URGENCY[a.lip.standing.kind] - URGENCY[b.lip.standing.kind]
            const aAhead =
                'ahead' in a.lip.standing ? a.lip.standing.ahead : null
            const bAhead =
                'ahead' in b.lip.standing ? b.lip.standing.ahead : null
            const isOver = !isLipOpen(a.lip.status)

            return (
                byUrgency ||
                (aAhead ?? Infinity) - (bAhead ?? Infinity) ||
                (isOver ? b.index - a.index : a.index - b.index)
            )
        })
        .map(({ lip }) => lip)
}

/** The lip the guest must not miss: on stage, or about to be called. */
export function calledLip(lips: readonly StandingLip[]): StandingLip | null {
    return (
        lips.find(
            ({ standing }) =>
                standing.kind === 'live' || standing.kind === 'up-next'
        ) ?? null
    )
}

/** The open lip whose turn comes first. `lips` are in the order of `standings`. */
export function nextLip(lips: readonly StandingLip[]): StandingLip | null {
    return lips.find(({ status }) => isLipOpen(status)) ?? null
}
