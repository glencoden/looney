'use client'

import { useEffect, useState } from 'react'
import type { BoardContent, LipId } from './board'

/** As long as `animate-arrive` runs. */
const FRESH_MS = 6000

/** The lips that have come in within the last seconds, while the board is open. */
export function useArrivals({
    live,
    upNext,
    waiting,
}: BoardContent): ReadonlySet<LipId> {
    const ids = [...(live ? [live] : []), ...upNext, ...waiting].map(
        ({ _id }) => _id
    )
    const [known, setKnown] = useState<ReadonlySet<LipId>>(() => new Set(ids))
    const [fresh, setFresh] = useState<ReadonlySet<LipId>>(new Set())
    const arrived = ids.filter((id) => !known.has(id))

    if (arrived.length > 0) {
        setKnown(new Set([...known, ...arrived]))
        setFresh(new Set([...fresh, ...arrived]))
    }

    useEffect(() => {
        if (fresh.size === 0) {
            return
        }

        const timer = setTimeout(() => setFresh(new Set()), FRESH_MS)

        return () => clearTimeout(timer)
    }, [fresh])

    return fresh
}
