'use client'

import { useState } from 'react'

/** The wait and the failure of the one act a control starts. */
export function useAct() {
    const [isPending, setIsPending] = useState(false)
    const [error, setError] = useState<unknown>(null)

    /** Resolves to whether the act succeeded. */
    async function run(act: () => Promise<unknown>): Promise<boolean> {
        let failure: unknown = null

        setIsPending(true)
        setError(null)

        try {
            await act()
        } catch (thrown) {
            failure = thrown ?? new Error('Rejected without a reason')
        }

        setIsPending(false)
        setError(failure)

        return failure === null
    }

    return { run, isPending, error, dismissError: () => setError(null) }
}
