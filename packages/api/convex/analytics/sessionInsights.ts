import { v } from 'convex/values'
import { getSession } from '../karaoke/sessionModel'
import { memberQuery } from '../lib/functions'
import { readSessionInsights } from './sessionInsightsModel'

/**
 * Takes the id as an address carries it. Null when it names no session here,
 * and as long as the session is open.
 */
export const read = memberQuery({
    args: { sessionId: v.string() },
    handler: async (ctx, args) => {
        const sessionId = ctx.db.normalizeId('session', args.sessionId)
        const session =
            sessionId &&
            (await getSession(ctx, ctx.organization._id, sessionId))

        return session?.endedAt === undefined
            ? null
            : readSessionInsights(ctx, session)
    },
})
