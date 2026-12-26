import {
    DUTIES,
    emptySlot,
    EVENT_VALUE_FIELDS,
    type EventFields,
    type ScheduleItemContent,
} from '@looney/domain/event'
import type { Infer } from 'convex/values'
import type { Doc, Id } from '../_generated/dataModel'
import type { DatabaseWriter, QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import type { eventActor, eventChange } from './tables'

// The one place that writes events, their schedule and lineup, and their log.
// Every function here changes the rows and appends the entry that says so, in
// the mutation of its caller. A change that changes nothing is not logged.
// What may be changed, and to what, is decided by the models that call it.

export type EventActor = Infer<typeof eventActor>
export type StoredEventChange = Infer<typeof eventChange>

type Event = Doc<'event'>
type Item = Doc<'event_schedule_item'>
type Slot = Doc<'event_lineup_slot'>

/** Past the guard of `MutationCtx`, which keeps everyone else out. */
function writerOf(ctx: MutationCtx): DatabaseWriter {
    return ctx.db as unknown as DatabaseWriter
}

async function append(
    ctx: MutationCtx,
    { _id: eventId, organizationId }: Pick<Event, '_id' | 'organizationId'>,
    actor: EventActor,
    change: StoredEventChange
) {
    await writerOf(ctx).insert('event_change', {
        organizationId,
        eventId,
        at: Date.now(),
        actor,
        change,
    })
}

/** In the event's order. */
export async function listScheduleItems(ctx: QueryCtx, eventId: Id<'event'>) {
    return ctx.db
        .query('event_schedule_item')
        .withIndex('by_eventId_and_position', (q) => q.eq('eventId', eventId))
        .collect()
}

/** With those of archived slot definitions, in no order. */
export async function listLineupSlots(ctx: QueryCtx, eventId: Id<'event'>) {
    return ctx.db
        .query('event_lineup_slot')
        .withIndex('by_eventId_and_slotDefinitionId', (q) =>
            q.eq('eventId', eventId)
        )
        .collect()
}

function fieldsOf(event: EventFields): EventFields {
    return {
        ...(Object.fromEntries(
            EVENT_VALUE_FIELDS.map((field) => [field, event[field]])
        ) as Omit<EventFields, 'isPublic'>),
        isPublic: event.isPublic,
    }
}

/** An event as its rows have it, in the shape its log is replayed to. */
export async function readSnapshot(ctx: QueryCtx, event: Event) {
    const schedule = await listScheduleItems(ctx, event._id)
    const lineup = await listLineupSlots(ctx, event._id)

    return {
        fields: fieldsOf(event),
        cancelledAt: event.cancelledAt ?? null,
        deletedAt: event.deletedAt ?? null,
        schedule: schedule.map(({ _id, time, label }) => ({
            itemId: _id,
            time,
            label,
        })),
        lineup: lineup.map((slot) => ({
            slotId: slot._id,
            slotDefinitionId: slot.slotDefinitionId,
            userId: slot.userId ?? null,
            note: slot.note,
            carryThere: slot.carryThere,
            setup: slot.setup,
            carryBack: slot.carryBack,
        })),
    }
}

async function logAsItStands(
    ctx: MutationCtx,
    event: Event,
    actor: EventActor
) {
    const { fields, cancelledAt, schedule, lineup } = await readSnapshot(
        ctx,
        event
    )

    await append(ctx, event, actor, {
        kind: 'created',
        fields,
        cancelledAt,
        schedule,
        lineup,
    })
}

async function insertSlot(
    ctx: MutationCtx,
    { _id: eventId, organizationId }: Pick<Event, '_id' | 'organizationId'>,
    slotDefinitionId: Id<'slot_definition'>
) {
    return writerOf(ctx).insert('event_lineup_slot', {
        organizationId,
        eventId,
        slotDefinitionId,
        note: '',
        carryThere: false,
        setup: false,
        carryBack: false,
    })
}

/** Gives it one open slot for each slot definition. */
export async function createEventRow(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    actor: EventActor,
    fields: EventFields,
    slotDefinitionIds: Id<'slot_definition'>[]
) {
    const eventId = await writerOf(ctx).insert('event', {
        organizationId,
        ...fields,
    })
    const event = { _id: eventId, organizationId }
    const lineup = []

    for (const slotDefinitionId of slotDefinitionIds) {
        lineup.push(
            emptySlot(
                await insertSlot(ctx, event, slotDefinitionId),
                slotDefinitionId
            )
        )
    }

    await append(ctx, event, actor, {
        kind: 'created',
        fields: fieldsOf(fields),
        cancelledAt: null,
        schedule: [],
        lineup,
    })

    return eventId
}

export async function setEventFields(
    ctx: MutationCtx,
    event: Event,
    actor: EventActor,
    fields: Partial<EventFields>
) {
    await writerOf(ctx).patch(event._id, fields)

    for (const field of EVENT_VALUE_FIELDS) {
        const after = fields[field]

        if (after !== undefined && after !== event[field]) {
            await append(ctx, event, actor, {
                kind: 'field-set',
                field,
                before: event[field],
                after,
            })
        }
    }

    const { isPublic } = fields

    if (isPublic !== undefined && isPublic !== event.isPublic) {
        await append(ctx, event, actor, {
            kind: 'listing-set',
            before: event.isPublic,
            after: isPublic,
        })
    }
}

export async function setEventCancellation(
    ctx: MutationCtx,
    event: Event,
    actor: EventActor,
    isCancelled: boolean
) {
    const { cancelledAt } = event

    if (isCancelled === (cancelledAt !== undefined)) {
        return
    }

    await writerOf(ctx).patch(event._id, {
        cancelledAt: isCancelled ? Date.now() : undefined,
    })
    await append(
        ctx,
        event,
        actor,
        cancelledAt === undefined
            ? { kind: 'cancelled' }
            : { kind: 'reinstated', cancelledAt }
    )
}

/** The rows stay. No model shows or changes the event from then on. */
export async function markEventDeleted(
    ctx: MutationCtx,
    event: Event,
    actor: EventActor,
    sessionIds: Id<'session'>[]
) {
    await writerOf(ctx).patch(event._id, { deletedAt: Date.now() })
    await append(ctx, event, actor, { kind: 'deleted', sessionIds })
}

async function writeOrder(
    ctx: MutationCtx,
    items: Item[],
    order: Id<'event_schedule_item'>[]
) {
    for (const item of items) {
        const position = order.indexOf(item._id)

        if (item.position !== position) {
            await writerOf(ctx).patch(item._id, { position })
        }
    }
}

/** At a place in the schedule, counted from 0. */
export async function addItem(
    ctx: MutationCtx,
    event: Event,
    actor: EventActor,
    position: number,
    { time, label }: ScheduleItemContent
) {
    const items = await listScheduleItems(ctx, event._id)
    const itemId = await writerOf(ctx).insert('event_schedule_item', {
        organizationId: event.organizationId,
        eventId: event._id,
        position,
        time,
        label,
    })
    const ids = items.map(({ _id }) => _id)

    await writeOrder(ctx, items, [
        ...ids.slice(0, position),
        itemId,
        ...ids.slice(position),
    ])
    await append(ctx, event, actor, {
        kind: 'item-added',
        itemId,
        position,
        time,
        label,
    })

    return itemId
}

export async function editItem(
    ctx: MutationCtx,
    event: Event,
    actor: EventActor,
    { _id: itemId, time, label }: Item,
    after: ScheduleItemContent
) {
    if (time === after.time && label === after.label) {
        return
    }

    await writerOf(ctx).patch(itemId, after)
    await append(ctx, event, actor, {
        kind: 'item-edited',
        itemId,
        before: { time, label },
        after,
    })
}

/** Takes the whole schedule as it stands, and the order it is to have. */
export async function moveItem(
    ctx: MutationCtx,
    event: Event,
    actor: EventActor,
    { _id: itemId, label }: Item,
    items: Item[],
    order: Id<'event_schedule_item'>[]
) {
    const before = items.findIndex(({ _id }) => _id === itemId)
    const after = order.indexOf(itemId)

    if (before === after) {
        return
    }

    await writeOrder(ctx, items, order)
    await append(ctx, event, actor, {
        kind: 'item-moved',
        itemId,
        label,
        before,
        after,
    })
}

/** The row goes. Its content is in the log. */
export async function removeItem(
    ctx: MutationCtx,
    event: Event,
    actor: EventActor,
    { _id: itemId, time, label }: Item
) {
    const items = await listScheduleItems(ctx, event._id)

    await writerOf(ctx).delete(itemId)
    await append(ctx, event, actor, {
        kind: 'item-removed',
        itemId,
        position: items.findIndex(({ _id }) => _id === itemId),
        time,
        label,
    })
}

export async function addSlot(
    ctx: MutationCtx,
    event: Event,
    actor: EventActor,
    slotDefinitionId: Id<'slot_definition'>
) {
    await append(ctx, event, actor, {
        kind: 'slot-added',
        slotId: await insertSlot(ctx, event, slotDefinitionId),
        slotDefinitionId,
    })
}

export async function setSlot(
    ctx: MutationCtx,
    event: Pick<Event, '_id' | 'organizationId'>,
    actor: EventActor,
    slot: Slot,
    {
        userId,
        note,
        ...duties
    }: Partial<Pick<Slot, 'note' | 'carryThere' | 'setup' | 'carryBack'>> & {
        /** Null leaves the slot open. */
        userId?: Id<'user'> | null
    }
) {
    const key = { slotId: slot._id, slotDefinitionId: slot.slotDefinitionId }
    const person = slot.userId ?? null

    if (userId !== undefined && userId !== person) {
        await writerOf(ctx).patch(slot._id, { userId: userId ?? undefined })
        await append(ctx, event, actor, {
            kind: 'slot-member-set',
            ...key,
            before: person,
            after: userId,
        })
    }

    if (note !== undefined && note !== slot.note) {
        await writerOf(ctx).patch(slot._id, { note })
        await append(ctx, event, actor, {
            kind: 'slot-note-set',
            ...key,
            before: slot.note,
            after: note,
        })
    }

    for (const duty of DUTIES) {
        const after = duties[duty]

        if (after !== undefined && after !== slot[duty]) {
            await writerOf(ctx).patch(slot._id, { [duty]: after })
            await append(ctx, event, actor, {
                kind: 'slot-duty-set',
                ...key,
                duty,
                before: slot[duty],
                after,
            })
        }
    }
}

/** Begins the log of an event that has none. False where there is one. */
export async function ensureLog(ctx: MutationCtx, event: Event) {
    const entry = await ctx.db
        .query('event_change')
        .withIndex('by_eventId', (q) => q.eq('eventId', event._id))
        .first()

    if (entry) {
        return false
    }

    await logAsItStands(ctx, event, { kind: 'system', reason: 'baseline' })

    return true
}

/** For what a test run made up. It leaves no trace of the event. */
export async function eraseTestEvent(ctx: MutationCtx, eventId: Id<'event'>) {
    const log = await ctx.db
        .query('event_change')
        .withIndex('by_eventId', (q) => q.eq('eventId', eventId))
        .collect()
    const rows = [
        ...log,
        ...(await listScheduleItems(ctx, eventId)),
        ...(await listLineupSlots(ctx, eventId)),
    ]

    for (const { _id } of rows) {
        await writerOf(ctx).delete(_id)
    }

    await writerOf(ctx).delete(eventId)
}
