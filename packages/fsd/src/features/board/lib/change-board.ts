import type { QueuedLipStatus } from '@looney/domain/karaoke'
import { moveBefore } from '@looney/domain/ordering'
import type { BoardContent, Lip, LipId } from '../model/board'

// What the server's commands make of a board, foretold.

const LIST = { 'up-next': 'upNext', waiting: 'waiting' } as const

export type Place = 'live' | QueuedLipStatus

export function lipsAt(board: BoardContent, place: Place): Lip[] {
    if (place === 'live') {
        return board.live ? [board.live] : []
    }

    return board[LIST[place]]
}

export function findLip(
    board: BoardContent,
    lipId: LipId
): { lip: Lip; place: Place } | null {
    for (const place of ['live', 'up-next', 'waiting'] as const) {
        const lip = lipsAt(board, place).find(({ _id }) => _id === lipId)

        if (lip) {
            return { lip, place }
        }
    }

    return null
}

export function withoutLip(board: BoardContent, lipId: LipId): BoardContent {
    const others = (lips: Lip[]) => lips.filter(({ _id }) => _id !== lipId)

    return {
        ...board,
        live: board.live?._id === lipId ? null : board.live,
        upNext: others(board.upNext),
        waiting: others(board.waiting),
    }
}

/** With the anchor gone, a lip from elsewhere goes last. */
export function withLipInQueue(
    board: BoardContent,
    lip: Lip,
    to: QueuedLipStatus,
    beforeLipId: LipId | null
): BoardContent {
    const list = lipsAt(board, to)
    const ids = list.map(({ _id }) => _id)
    const rest = withoutLip(board, lip._id)

    if (ids.includes(lip._id)) {
        const byId = new Map(list.map((each) => [each._id, each]))

        return {
            ...rest,
            [LIST[to]]: moveBefore(ids, lip._id, beforeLipId).flatMap(
                (id) => byId.get(id) ?? []
            ),
        }
    }

    const found = ids.findIndex((id) => id === beforeLipId)
    const at = found === -1 ? list.length : found

    return {
        ...rest,
        [LIST[to]]: [...list.slice(0, at), lip, ...list.slice(at)],
    }
}

export function withLipMoved(
    board: BoardContent,
    lipId: LipId,
    to: QueuedLipStatus,
    beforeLipId: LipId | null
): BoardContent {
    const found = findLip(board, lipId)

    return found ? withLipInQueue(board, found.lip, to, beforeLipId) : board
}

export function withLipLive(
    board: BoardContent,
    lipId: LipId,
    now: number
): BoardContent {
    const found = findLip(board, lipId)

    return !found || found.place === 'live'
        ? board
        : {
              ...withoutLip(board, lipId),
              live: { ...found.lip, liveAt: now },
          }
}
