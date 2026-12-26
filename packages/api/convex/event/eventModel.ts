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
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { detachSessionsFromEvent } from '../karaoke/sessionModel'
import { boundTextOrRefuse, calendarDayOrRefuse, refuse } from '../lib/refuse'
import { listSlotDefinitions } from '../organization/slotDefinitionModel'
import {
    createEventRow,
    eraseTestEvent,
    markEventDeleted,
    setEventCancellation,
    setEventFields,
    type EventActor,
} from './eventLedger'
import { fillLineup } from './lineupSlotModel'

export type EventEdit = Partial<
    Record<EventTextField | EventWebAddressField, string>
> & { date?: string; isPublic?: boolean }

/** Null for one that has been deleted, too. */
export async function getEvent(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    eventId: Id<'event'>
) {
    const event = await ctx.db.get(eventId)

    return event?.organizationId === organizationId &&
        event.deletedAt === undefined
        ? event
        : null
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
        .withIndex('by_organizationId_and_deletedAt_and_date', (q) =>
            q
                .eq('organizationId', organizationId)
                .eq('deletedAt', undefined)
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
        .withIndex('by_organizationId_and_deletedAt_and_date', (q) =>
            q
                .eq('organizationId', organizationId)
                .eq('deletedAt', undefined)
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
        .withIndex(
            'by_organizationId_and_isPublic_and_deletedAt_and_date',
            (q) =>
                q
                    .eq('organizationId', organizationId)
                    .eq('isPublic', true)
                    .eq('deletedAt', undefined)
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

function boundEdit(edit: EventEdit): EventEdit {
    const bounded = { ...edit }

    for (const field of Object.keys(EVENT_TEXT_BOUNDS) as EventTextField[]) {
        const value = edit[field]

        if (value !== undefined) {
            bounded[field] = boundTextOrRefuse(value, EVENT_TEXT_BOUNDS[field])
        }
    }

    for (const field of Object.keys(
        EVENT_WEB_ADDRESS_BOUNDS
    ) as EventWebAddressField[]) {
        const value = edit[field]

        if (value !== undefined) {
            bounded[field] = webAddressOrRefuse(value, field)
        }
    }

    if (edit.date !== undefined) {
        calendarDayOrRefuse(edit.date)
    }

    return bounded
}

export async function createEvent(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    actor: EventActor,
    given: { title: string; date: string; location: string } & EventEdit
) {
    const definitions = await listSlotDefinitions(ctx, organizationId)

    return createEventRow(
        ctx,
        organizationId,
        actor,
        {
            locationUrl: '',
            link: '',
            contactPerson: '',
            fee: '',
            description: '',
            isPublic: false,
            publicNote: '',
            ...given,
            ...boundEdit(given),
        },
        definitions.map(({ _id }) => _id)
    )
}

export async function updateEvent(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    actor: EventActor,
    eventId: Id<'event'>,
    edit: EventEdit
) {
    const event = await requireEvent(ctx, organizationId, eventId)

    await setEventFields(ctx, event, actor, boundEdit(edit))

    // A past event got no slot for a definition added since it took place.
    if (edit.date !== undefined && edit.date > event.date) {
        await fillLineup(ctx, event, actor)
    }
}

export async function setEventCancelled(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    actor: EventActor,
    eventId: Id<'event'>,
    isCancelled: boolean
) {
    await setEventCancellation(
        ctx,
        await requireEvent(ctx, organizationId, eventId),
        actor,
        isCancelled
    )
}

export async function deleteEvent(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    actor: EventActor,
    eventId: Id<'event'>
) {
    await markEventDeleted(
        ctx,
        await requireEvent(ctx, organizationId, eventId),
        actor,
        await detachSessionsFromEvent(ctx, eventId)
    )
}

export async function eraseEventsOfTestRun(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    run: string
) {
    const events = await ctx.db
        .query('event')
        .withIndex('by_organizationId_and_deletedAt_and_date', (q) =>
            q.eq('organizationId', organizationId)
        )
        .collect()

    for (const { _id, title } of events) {
        if (title.includes(run)) {
            await detachSessionsFromEvent(ctx, _id)
            await eraseTestEvent(ctx, _id)
        }
    }
}
