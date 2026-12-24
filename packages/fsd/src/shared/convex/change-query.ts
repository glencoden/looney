import type { OptimisticLocalStore } from 'convex/browser'
import type {
    FunctionArgs,
    FunctionReference,
    FunctionReturnType,
} from 'convex/server'

/** Inside an optimistic update: changes a query's result where the client holds one. */
export function changeQuery<Query extends FunctionReference<'query'>>(
    store: OptimisticLocalStore,
    query: Query,
    args: FunctionArgs<Query>,
    change: (
        value: NonNullable<FunctionReturnType<Query>>
    ) => FunctionReturnType<Query>
) {
    const value = store.getQuery(query, args)

    if (value !== undefined && value !== null) {
        store.setQuery(query, args, change(value))
    }
}
