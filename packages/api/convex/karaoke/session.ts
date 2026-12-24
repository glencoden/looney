import { paginationOptsValidator } from 'convex/server'
import { v } from 'convex/values'
import type { Doc } from '../_generated/dataModel'
import { internalMutation, type QueryCtx } from '../_generated/server'
import { getSetlistTitle } from '../catalog/setlistModel'
import { getEvent } from '../event/eventModel'
import { memberMutation, memberQuery } from '../lib/functions'
import { countLipsByStatus } from './lipModel'
import {
    createSession,
    deleteSession,
    endOpenSession,
    endSession,
    getSession,
    listEventSessions,
    listOpenSessions,
    paginatePastSessions,
} from './sessionModel'

/** Whether it has started is for the caller's clock: `sessionStateAt`. */
async function summaryOf(
    ctx: QueryCtx,
    {
        _id,
        organizationId,
        title,
        startsAt,
        endedAt,
        eventId,
        setlistId,
    }: Doc<'session'>
) {
    const event = eventId && (await getEvent(ctx, organizationId, eventId))

    return {
        _id,
        title,
        startsAt,
        endedAt: endedAt ?? null,
        event: event ? { _id: event._id, title: event.title } : null,
        setlistTitle: setlistId ? await getSetlistTitle(ctx, setlistId) : null,
    }
}

/** Running and still to start, by their start. */
export const listOpen = memberQuery({
    args: {},
    handler: async (ctx) => {
        const sessions = await listOpenSessions(ctx, ctx.organization._id)

        return Promise.all(sessions.map((session) => summaryOf(ctx, session)))
    },
})

/** The one that ended last comes first. */
export const listPast = memberQuery({
    args: { paginationOpts: paginationOptsValidator },
    handler: async (ctx, { paginationOpts }) => {
        const result = await paginatePastSessions(
            ctx,
            ctx.organization._id,
            paginationOpts
        )

        return {
            ...result,
            page: await Promise.all(
                result.page.map((session) => summaryOf(ctx, session))
            ),
        }
    },
})

/**
 * Open and past, by their start. Takes the id as an address carries it. Empty
 * when it names no event here.
 */
export const listByEvent = memberQuery({
    args: { eventId: v.string() },
    handler: async (ctx, args) => {
        const eventId = ctx.db.normalizeId('event', args.eventId)
        const sessions = eventId
            ? await listEventSessions(ctx, ctx.organization._id, eventId)
            : []

        return Promise.all(sessions.map((session) => summaryOf(ctx, session)))
    },
})

/** Takes the id as an address carries it. Null when it names no session here. */
export const get = memberQuery({
    args: { sessionId: v.string() },
    handler: async (ctx, args) => {
        const sessionId = ctx.db.normalizeId('session', args.sessionId)
        const session =
            sessionId &&
            (await getSession(ctx, ctx.organization._id, sessionId))

        return (
            session && {
                ...(await summaryOf(ctx, session)),
                joinCode: session.joinCode,
                hideFavorites: session.hideFavorites,
                lipCounts: await countLipsByStatus(ctx, session._id),
            }
        )
    },
})

export const create = memberMutation({
    args: {
        title: v.string(),
        setlistId: v.id('setlist'),
        eventId: v.optional(v.id('event')),
        /** Now, where absent. */
        startsAt: v.optional(v.number()),
        hideFavorites: v.boolean(),
    },
    handler: async (ctx, given) =>
        createSession(ctx, ctx.organization._id, given),
})

/** Ending one that has ended does nothing. */
export const end = memberMutation({
    args: { sessionId: v.id('session') },
    handler: async (ctx, { sessionId }) => {
        await endSession(ctx, ctx.organization._id, sessionId)
    },
})

/** Only before its start. */
export const remove = memberMutation({
    args: { sessionId: v.id('session') },
    handler: async (ctx, { sessionId }) => {
        await deleteSession(ctx, ctx.organization._id, sessionId)
    },
})

export const endForgotten = internalMutation({
    args: { sessionId: v.id('session') },
    handler: async (ctx, { sessionId }) => {
        await endOpenSession(ctx, sessionId)
    },
})
