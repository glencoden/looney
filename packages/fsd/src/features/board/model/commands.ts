'use client'

import { api } from '@looney/api/convex'
import type { QueuedLipStatus } from '@looney/domain/karaoke'
import type { RefusalCode } from '@looney/domain/refusal'
import type { OptimisticLocalStore } from 'convex/browser'
import { useMutation } from 'convex/react'
import { ConvexError } from 'convex/values'
import { useState } from 'react'
import { changeQuery, useAct } from '../../../shared/convex'
import {
    findLip,
    lipsAt,
    withLipInQueue,
    withLipLive,
    withLipMoved,
    withoutLip,
} from '../lib/change-board'
import type { BoardContent, BoardIds, Lip, LipId } from './board'

/** A withdrawal that can still be undone, with the place to return to. */
export type Withdrawal = {
    lip: Lip
    from: QueuedLipStatus
    beforeLipId: LipId | null
}

export type NewDemoLip = { song: Lip['song']; singerName: string }

/** What the server would say, had the command been sent. */
const queueChanged = () =>
    new ConvexError({ code: 'QUEUE_CHANGED' satisfies RefusalCode })

const UNCONFIRMED = 'unconfirmed:'

/** Known only to this client so far, so no command can name it. */
export function isUnconfirmed(lipId: LipId): boolean {
    return lipId.startsWith(UNCONFIRMED)
}

/** Every command shows at once, and is taken back if the server refuses it. */
export function useBoardCommands(ids: BoardIds, board: BoardContent) {
    const { run, error, dismissError } = useAct()
    const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([])
    const { organizationId } = ids

    const change = (
        store: OptimisticLocalStore,
        to: (board: BoardContent) => BoardContent
    ) => changeQuery(store, api.karaoke.board.read, ids, to)

    const moveToQueue = useMutation(
        api.karaoke.board.moveToQueue
    ).withOptimisticUpdate((store, { lipId, to, beforeLipId }) =>
        change(store, (shown) => withLipMoved(shown, lipId, to, beforeLipId))
    )
    const callLive = useMutation(
        api.karaoke.board.callLive
    ).withOptimisticUpdate((store, { lipId }) =>
        change(store, (shown) => withLipLive(shown, lipId, Date.now()))
    )
    const withdraw = useMutation(
        api.karaoke.board.withdraw
    ).withOptimisticUpdate((store, { lipId }) =>
        change(store, (shown) => withoutLip(shown, lipId))
    )
    const resetLyrics = useMutation(
        api.karaoke.board.resetLyrics
    ).withOptimisticUpdate((store) =>
        change(store, (shown) => ({
            ...shown,
            session: { ...shown.session, lyricsResetAt: Date.now() },
        }))
    )
    const undoWithdraw = useMutation(api.karaoke.board.undoWithdraw)
    const addDemo = useMutation(api.karaoke.board.addDemo)

    function forget(lipId: LipId) {
        setWithdrawals((all) => all.filter(({ lip }) => lip._id !== lipId))
    }

    return {
        error,
        dismissError,
        withdrawals,
        forget,
        refuseAsChanged: () => void run(() => Promise.reject(queueChanged())),
        move: (lipId: LipId, to: QueuedLipStatus, beforeLipId: LipId | null) =>
            void run(() =>
                moveToQueue({
                    organizationId,
                    lipId,
                    to,
                    // An unconfirmed lip is the last one.
                    beforeLipId:
                        beforeLipId && isUnconfirmed(beforeLipId)
                            ? null
                            : beforeLipId,
                })
            ),
        callLive: (lipId: LipId) =>
            void run(() =>
                callLive({
                    organizationId,
                    lipId,
                    replacesLipId: board.live?._id ?? null,
                })
            ),
        resetLyrics: () =>
            void run(() =>
                resetLyrics({ organizationId, sessionId: board.session._id })
            ),
        withdraw: async (lipId: LipId) => {
            const found = findLip(board, lipId)

            if (!found || found.place === 'live') {
                return
            }

            const { lip, place: from } = found
            const list = lipsAt(board, from)
            const beforeLipId = list[list.indexOf(lip) + 1]?._id ?? null

            setWithdrawals((all) => [...all, { lip, from, beforeLipId }])

            if (!(await run(() => withdraw({ organizationId, lipId })))) {
                forget(lipId)
            }
        },
        undoWithdraw: ({ lip, from, beforeLipId }: Withdrawal) => {
            forget(lip._id)
            void run(() =>
                undoWithdraw.withOptimisticUpdate((store) =>
                    change(store, (shown) =>
                        withLipInQueue(shown, lip, from, beforeLipId)
                    )
                )({ organizationId, lipId: lip._id })
            )
        },
        addDemo: ({ song, singerName }: NewDemoLip) => {
            const lip: Lip = {
                _id: `${UNCONFIRMED}${crypto.randomUUID()}` as LipId,
                song,
                singerName,
                isDemo: true,
                createdAt: Date.now(),
                liveAt: null,
            }

            void run(() =>
                addDemo.withOptimisticUpdate((store) =>
                    change(store, (shown) =>
                        withLipInQueue(shown, lip, 'waiting', null)
                    )
                )({
                    organizationId,
                    sessionId: board.session._id,
                    songId: song._id,
                    singerName,
                })
            )
        },
    }
}

export type BoardCommands = ReturnType<typeof useBoardCommands>
