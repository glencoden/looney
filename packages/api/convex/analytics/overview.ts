import { v } from 'convex/values'
import { memberQuery } from '../lib/functions'
import { readOverview } from './overviewModel'

/**
 * Over the sessions that have ended and started from `from` on and before
 * `until`, both instants. The caller knows when its calendar days begin.
 */
export const read = memberQuery({
    args: {
        from: v.union(v.number(), v.null()),
        until: v.union(v.number(), v.null()),
    },
    handler: async (ctx, period) =>
        readOverview(ctx, ctx.organization._id, period),
})
