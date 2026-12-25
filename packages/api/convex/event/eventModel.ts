import { addDays } from '@looney/domain/calendar-day'
import {
    EVENT_TEXT_BOUNDS,
    EVENT_WEB_ADDRESS_BOUNDS,
    parseWebAddress,
    PUBLIC_EVENT_DAYS,
    type EventTextField,
    type EventWebAddressField,
} from '@looney/domain/event'
import type { PaginationOptions } from 'convex/server'
import type { Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'
import { detachSessionsFromEvent } from '../karaoke/sessionModel'
import { boundTextOrRefuse, calendarDayOrRefuse, refuse } from '../lib/refuse'
import { deleteLineup, fillLineup } from './lineupSlotModel'
import { deleteSchedule } from './scheduleItemModel'

export type EventChange = Partial<
    Record<EventTextField | EventWebAddressField, string>
> & { date?: string; isPublic?: boolean }

export async function getEvent(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    eventId: Id<'event'>
) {
    const event = await ctx.db.get(eventId)

    return event?.organizationId === organizationId ? event : null
}

export async function requireEvent(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    eventId: Id<'event'>
) {
    return (await getEvent(ctx, organizationId, eventId)) ?? refuse('NOT_FOUND')
}

/** The next one first. An event on the day itself is still upcoming. */
export async function listUpcomingEvents(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    today: string
) {
    return ctx.db
        .query('event')
        .withIndex('by_organizationId_and_date', (q) =>
            q
                .eq('organizationId', organizationId)
                .gte('date', calendarDayOrRefuse(today))
        )
        .collect()
}

/** The latest one first. */
export async function paginatePastEvents(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    today: string,
    paginationOpts: PaginationOptions
) {
    return ctx.db
        .query('event')
        .withIndex('by_organizationId_and_date', (q) =>
            q
                .eq('organizationId', organizationId)
                .lt('date', calendarDayOrRefuse(today))
        )
        .order('desc')
        .paginate(paginationOpts)
}

/** A caller names `today`, so the days alone would not bound what is read. */
const PUBLIC_EVENTS_READ = 200

/** Oldest first, back to `PUBLIC_EVENT_DAYS` before today. */
export async function listPublicEvents(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    today: string
) {
    const from = addDays(calendarDayOrRefuse(today), -PUBLIC_EVENT_DAYS)
    const events = await ctx.db
        .query('event')
        .withIndex('by_organizationId_and_isPublic_and_date', (q) =>
            q
                .eq('organizationId', organizationId)
                .eq('isPublic', true)
                .gte('date', from)
        )
        .order('desc')
        .take(PUBLIC_EVENTS_READ)

    return events
        .reverse()
        .filter(({ cancelledAt }) => cancelledAt === undefined)
}

function webAddressOrRefuse(value: string, field: EventWebAddressField) {
    return boundTextOrRefuse(
        parseWebAddress(value) ?? refuse('WEB_ADDRESS_INVALID', field),
        EVENT_WEB_ADDRESS_BOUNDS[field]
    )
}

function boundChange(change: EventChange): EventChange {
    const bounded = { ...change }

    for (const field of Object.keys(EVENT_TEXT_BOUNDS) as EventTextField[]) {
        const value = change[field]

        if (value !== undefined) {
            bounded[field] = boundTextOrRefuse(value, EVENT_TEXT_BOUNDS[field])
        }
    }

    for (const field of Object.keys(
        EVENT_WEB_ADDRESS_BOUNDS
    ) as EventWebAddressField[]) {
        const value = change[field]

        if (value !== undefined) {
            bounded[field] = webAddressOrRefuse(value, field)
        }
    }

    if (change.date !== undefined) {
        calendarDayOrRefuse(change.date)
    }

    return bounded
}

export async function createEvent(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    given: { title: string; date: string; location: string }
) {
    const eventId = await ctx.db.insert('event', {
        organizationId,
        locationUrl: '',
        link: '',
        contactPerson: '',
        fee: '',
        description: '',
        isPublic: false,
        publicNote: '',
        ...given,
        ...boundChange(given),
    })

    await fillLineup(ctx, organizationId, eventId)

    return eventId
}

export async function updateEvent(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    eventId: Id<'event'>,
    change: EventChange
) {
    const { date } = await requireEvent(ctx, organizationId, eventId)

    await ctx.db.patch(eventId, boundChange(change))

    // A past event got no slot for a definition added since it took place.
    if (change.date !== undefined && change.date > date) {
        await fillLineup(ctx, organizationId, eventId)
    }
}

export async function setEventCancelled(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    eventId: Id<'event'>,
    isCancelled: boolean
) {
    const { cancelledAt } = await requireEvent(ctx, organizationId, eventId)

    await ctx.db.patch(eventId, {
        cancelledAt: isCancelled ? (cancelledAt ?? Date.now()) : undefined,
    })
}

export async function deleteEvent(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    eventId: Id<'event'>
) {
    await requireEvent(ctx, organizationId, eventId)
    await deleteSchedule(ctx, eventId)
    await deleteLineup(ctx, eventId)
    await detachSessionsFromEvent(ctx, eventId)
    await ctx.db.delete(eventId)
}

export async function deleteEventsOfTestRun(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    run: string
) {
    const events = await ctx.db
        .query('event')
        .withIndex('by_organizationId_and_date', (q) =>
            q.eq('organizationId', organizationId)
        )
        .collect()

    for (const { _id, title } of events) {
        if (title.includes(run)) {
            await deleteEvent(ctx, organizationId, _id)
        }
    }
}
