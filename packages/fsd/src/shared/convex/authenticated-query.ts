'use client'

import {
    useConvexAuth,
    useQuery,
    type OptionalRestArgsOrSkip,
} from 'convex/react'
import type { FunctionReference, FunctionReturnType } from 'convex/server'

/** Undefined while Convex has not yet confirmed the sign-in, as while loading. */
export function useAuthenticatedQuery<Query extends FunctionReference<'query'>>(
    query: Query,
    ...args: OptionalRestArgsOrSkip<Query>
): FunctionReturnType<Query> | undefined {
    const { isAuthenticated } = useConvexAuth()

    return useQuery(query, ...(isAuthenticated ? args : ['skip' as const]))
}
