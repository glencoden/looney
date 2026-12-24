import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import type { Refusal } from '@looney/domain/refusal'
import { useMutation } from 'convex/react'
import { ConvexError } from 'convex/values'
import { useState } from 'react'
import { useAct, useAuthenticatedQuery } from '../../../shared/convex'

const FAILED = new ConvexError<Refusal>({ code: 'SYLLABLE_CHECK_FAILED' })

/** Asks the model for the syllables of words that have no breaks yet. */
export function useSyllableCheck(organizationId: Id<'organization'>) {
    const request = useMutation(api.catalog.syllableCheck.request)
    const { run, isPending: isAsking, error, dismissError } = useAct()
    const [checkId, setCheckId] = useState<Id<'syllable_check'> | null>(null)
    const state = useAuthenticatedQuery(
        api.catalog.syllableCheck.get,
        checkId ? { organizationId, syllableCheckId: checkId } : 'skip'
    )

    return {
        ask: (lyrics: string) => {
            setCheckId(null)

            return run(async () =>
                setCheckId(await request({ organizationId, lyrics }))
            )
        },
        dismiss: () => {
            dismissError()
            setCheckId(null)
        },
        isPending:
            isAsking ||
            (checkId !== null &&
                (state === undefined || state?.status === 'pending')),
        error: error ?? (state?.status === 'failed' ? FAILED : null),
        /** The split words, once there are any. */
        splits: state?.status === 'done' ? state.splits : null,
    }
}
