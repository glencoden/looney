'use client'

import { useRef, useState } from 'react'

/**
 * The wait and the failure of the acts one control starts. Acts may overlap:
 * the wait lasts until the last one ends, and a failure stays until the next
 * act starts, whatever the others did.
 */
export function useAct() {
    const inFlight = useRef(0)
    const [isPending, setIsPending] = useState(false)
    const [error, setError] = useState<unknown>(null)

    /** Resolves to whether the act succeeded. */
    async function run(act: () => Promise<unknown>): Promise<boolean> {
        let failure: unknown = null

        inFlight.current += 1
        setIsPending(true)
        setError(null)

        try {
            await act()
        } catch (thrown) {
            failure = thrown ?? new Error('Rejected without a reason')
        }

        inFlight.current -= 1
        setIsPending(inFlight.current > 0)

        if (failure !== null) {
            setError(failure)
        }

        return failure === null
    }

    return { run, isPending, error, dismissError: () => setError(null) }
}
