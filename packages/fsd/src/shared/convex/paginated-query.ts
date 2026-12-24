'use client'

import {
    useConvexAuth,
    usePaginatedQuery,
    type PaginatedQueryArgs,
    type PaginatedQueryReference,
    type UsePaginatedQueryReturnType,
} from 'convex/react'

/** Loading its first page while Convex has not yet confirmed the sign-in. */
export function useAuthenticatedPaginatedQuery<
    Query extends PaginatedQueryReference,
>(
    query: Query,
    args: PaginatedQueryArgs<Query>,
    options: { initialNumItems: number }
): UsePaginatedQueryReturnType<Query> {
    const { isAuthenticated } = useConvexAuth()

    return usePaginatedQuery(query, isAuthenticated ? args : 'skip', options)
}
