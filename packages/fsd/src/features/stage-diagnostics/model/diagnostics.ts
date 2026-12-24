import { api } from '@looney/api/convex'
import { useConvex } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { useMembership } from '../../../entities/membership'
import { useAuthenticatedQuery } from '../../../shared/convex'

const BATCHES_PER_PAGE = 10

export type SessionDiagnostics = NonNullable<
    FunctionReturnType<typeof api.stage.diagnostic.read>
>
export type DiagnosedSong = SessionDiagnostics['songs'][number]

/** Null for an id that names no session here, undefined while loading. */
export function useDiagnostics(sessionId: string) {
    const { organization } = useMembership()

    return useAuthenticatedQuery(api.stage.diagnostic.read, {
        organizationId: organization._id,
        sessionId,
    })
}

/** Undefined while loading. */
export function useSongLog(
    sessionId: string,
    { runId, fromSeq, untilSeq }: DiagnosedSong
) {
    const { organization } = useMembership()

    return useAuthenticatedQuery(api.stage.diagnostic.readSongLog, {
        organizationId: organization._id,
        sessionId,
        runId,
        fromSeq,
        untilSeq,
    })
}

/** Fetches the whole log of a session and hands it to the browser as a file. */
export function useLogDownload(sessionId: string, title: string) {
    const convex = useConvex()
    const { organization } = useMembership()

    return async () => {
        const parts: string[] = []
        let cursor: string | null = null

        for (;;) {
            const result: FunctionReturnType<
                typeof api.stage.diagnostic.pageLog
            > = await convex.query(api.stage.diagnostic.pageLog, {
                organizationId: organization._id,
                sessionId,
                paginationOpts: { numItems: BATCHES_PER_PAGE, cursor },
            })

            parts.push(...result.page)

            if (result.isDone) {
                break
            }

            cursor = result.continueCursor
        }

        const url = URL.createObjectURL(
            new Blob(parts, { type: 'application/x-ndjson' })
        )
        const link = document.createElement('a')

        link.href = url
        link.download = `${title.replace(/[^\p{L}\p{N}]+/gu, '-')}.jsonl`
        link.click()
        URL.revokeObjectURL(url)
    }
}
