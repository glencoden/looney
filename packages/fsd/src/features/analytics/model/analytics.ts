import { api } from '@looney/api/convex'
import type { FunctionReturnType } from 'convex/server'
import { useState } from 'react'
import { useMembership } from '../../../entities/membership'
import { useAuthenticatedQuery } from '../../../shared/convex'
import { instantsOf, type Period } from '../lib/period'

export type Overview = FunctionReturnType<typeof api.analytics.overview.read>
export type SessionTold = NonNullable<
    FunctionReturnType<typeof api.analytics.sessionInsights.read>
>

/**
 * While another period loads, the one shown before stays and is stale.
 * Undefined only until the first has loaded.
 */
export function useOverview(period: Period) {
    const { organization } = useMembership()
    const loaded = useAuthenticatedQuery(api.analytics.overview.read, {
        organizationId: organization._id,
        ...instantsOf(period),
    })
    const [last, setLast] = useState(loaded)

    if (loaded && loaded !== last) {
        setLast(loaded)
    }

    return { overview: loaded ?? last, isStale: !loaded }
}

/** Null for an id that names no ended session here, undefined while loading. */
export function useSessionInsights(sessionId: string) {
    const { organization } = useMembership()

    return useAuthenticatedQuery(api.analytics.sessionInsights.read, {
        organizationId: organization._id,
        sessionId,
    })
}
