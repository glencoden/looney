import { paginationOptsValidator } from 'convex/server'
import { v } from 'convex/values'
import type { QueryCtx } from '../_generated/server'
import type { Id } from '../_generated/dataModel'
import { getSession } from '../karaoke/sessionModel'
import { adminQuery, stageMutation } from '../lib/functions'
import { refuse } from '../lib/refuse'
import {
    paginateLog,
    readLogRange,
    storeLog,
    summarizeSession,
} from './diagnosticModel'

async function sessionAt(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    address: string
) {
    const sessionId = ctx.db.normalizeId('session', address)

    return sessionId && getSession(ctx, organizationId, sessionId)
}

/** Answers with the `seq` up to which this stretch is stored. */
export const upload = stageMutation({
    args: {
        runId: v.string(),
        machineId: v.string(),
        version: v.string(),
        system: v.string(),
        sessionId: v.union(v.string(), v.null()),
        log: v.string(),
    },
    handler: async (ctx, args) => ({
        storedUntilSeq: await storeLog(ctx, ctx.stageKey, args),
    }),
})

/** Takes the id as an address carries it. Null when it names no session here. */
export const read = adminQuery({
    args: { sessionId: v.string() },
    handler: async (ctx, { sessionId }) => {
        const session = await sessionAt(ctx, ctx.organization._id, sessionId)

        return (
            session && {
                title: session.title,
                startsAt: session.startsAt,
                ...(await summarizeSession(ctx, session._id)),
            }
        )
    },
})

/** The log of one song's time on screen, with some of what is around it. */
export const readSongLog = adminQuery({
    args: {
        sessionId: v.string(),
        runId: v.string(),
        fromSeq: v.number(),
        untilSeq: v.union(v.number(), v.null()),
    },
    handler: async (ctx, { sessionId, ...range }) => {
        const session =
            (await sessionAt(ctx, ctx.organization._id, sessionId)) ??
            refuse('NOT_FOUND')

        return readLogRange(ctx, session._id, range)
    },
})

export const pageLog = adminQuery({
    args: { sessionId: v.string(), paginationOpts: paginationOptsValidator },
    handler: async (ctx, { sessionId, paginationOpts }) => {
        const session =
            (await sessionAt(ctx, ctx.organization._id, sessionId)) ??
            refuse('NOT_FOUND')

        return paginateLog(ctx, session._id, paginationOpts)
    },
})
