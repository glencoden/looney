import { paginationOptsValidator, type PaginationResult } from 'convex/server'
import { v } from 'convex/values'
import { internalMutation, internalQuery } from '../_generated/server'
import { memberQuery } from '../lib/functions'
import { requireOrganizationBySlug } from '../organization/organizationModel'
import { ensureLog } from './eventLedger'
import {
    checkEventLog,
    listEventLog,
    logReader,
    paginateEventLog,
    paginateEventsEverMade,
} from './eventLogModel'
import { getEvent } from './eventModel'

/** What happened to an event, the latest first. */
export const list = memberQuery({
    args: { eventId: v.string(), paginationOpts: paginationOptsValidator },
    handler: async (ctx, args) => {
        const organizationId = ctx.organization._id
        const eventId = ctx.db.normalizeId('event', args.eventId)

        if (!eventId || !(await getEvent(ctx, organizationId, eventId))) {
            return { page: [], isDone: true, continueCursor: '' }
        }

        const { page, ...rest } = await paginateEventLog(
            ctx,
            eventId,
            args.paginationOpts
        )
        const { readActor, readChange } = await logReader(ctx, organizationId)

        return {
            ...rest,
            page: await Promise.all(
                page.map(async ({ _id, at, actor, change }) => ({
                    _id,
                    at,
                    actor: await readActor(actor),
                    change: await readChange(change),
                }))
            ),
        }
    },
})

// The rest is run from the CLI.

/** The whole log of one event as it is stored, also of a deleted one. */
export const read = internalQuery({
    args: { eventId: v.id('event') },
    handler: async (ctx, { eventId }) => listEventLog(ctx, eventId),
})

const EVENTS_PER_RUN = 100

const pageArgs = {
    organizationSlug: v.string(),
    /** The `next` of the run before. */
    cursor: v.optional(v.string()),
}

const nextOf = ({ isDone, continueCursor }: PaginationResult<unknown>) =>
    isDone ? null : continueCursor

/**
 * Replays the log of every event, or of the one named, and compares it with
 * the event as it stands. `wrong` is empty where nothing was lost.
 */
export const check = internalQuery({
    args: { ...pageArgs, eventId: v.optional(v.id('event')) },
    handler: async (ctx, { organizationSlug, eventId, cursor = null }) => {
        const { _id: organizationId } = await requireOrganizationBySlug(
            ctx,
            organizationSlug
        )
        const { page, ...rest } = await paginateEventsEverMade(
            ctx,
            organizationId,
            { numItems: EVENTS_PER_RUN, cursor }
        )
        const named = eventId && (await ctx.db.get(eventId))
        const events = eventId
            ? named?.organizationId === organizationId
                ? [named]
                : []
            : page
        const wrong = []

        for (const event of events) {
            const mismatch = await checkEventLog(ctx, event)

            if (mismatch) {
                wrong.push({ eventId: event._id, mismatch })
            }
        }

        return {
            checked: events.length,
            wrong,
            next: eventId ? null : nextOf({ page, ...rest }),
        }
    },
})

/** Begins the log of every event that is older than the log. */
export const backfill = internalMutation({
    args: pageArgs,
    handler: async (ctx, { organizationSlug, cursor = null }) => {
        const { _id: organizationId } = await requireOrganizationBySlug(
            ctx,
            organizationSlug
        )
        const result = await paginateEventsEverMade(ctx, organizationId, {
            numItems: EVENTS_PER_RUN,
            cursor,
        })
        let begun = 0

        for (const event of result.page) {
            begun += (await ensureLog(ctx, event)) ? 1 : 0
        }

        return { begun, next: nextOf(result) }
    },
})
