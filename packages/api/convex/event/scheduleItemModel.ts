import { SCHEDULE_ITEM_LABEL, SCHEDULE_ITEM_TIME } from '@looney/domain/event'
import { moveBefore } from '@looney/domain/ordering'
import type { Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'
import { boundTextOrRefuse, refuse } from '../lib/refuse'
import { requireEvent } from './eventModel'

/** In the event's order. */
export async function listSchedule(ctx: QueryCtx, eventId: Id<'event'>) {
    return ctx.db
        .query('event_schedule_item')
        .withIndex('by_eventId_and_position', (q) => q.eq('eventId', eventId))
        .collect()
}

async function requireScheduleItem(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    scheduleItemId: Id<'event_schedule_item'>
) {
    const item = await ctx.db.get(scheduleItemId)

    return item?.organizationId === organizationId ? item : refuse('NOT_FOUND')
}

/** Adds at the end. */
export async function addScheduleItem(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    eventId: Id<'event'>,
    { time, label }: { time: string; label: string }
) {
    await requireEvent(ctx, organizationId, eventId)

    const last = (await listSchedule(ctx, eventId)).at(-1)

    await ctx.db.insert('event_schedule_item', {
        organizationId,
        eventId,
        position: (last?.position ?? -1) + 1,
        time: boundTextOrRefuse(time, SCHEDULE_ITEM_TIME),
        label: boundTextOrRefuse(label, SCHEDULE_ITEM_LABEL),
    })
}

export async function updateScheduleItem(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    scheduleItemId: Id<'event_schedule_item'>,
    { time, label }: { time: string; label: string }
) {
    await requireScheduleItem(ctx, organizationId, scheduleItemId)
    await ctx.db.patch(scheduleItemId, {
        time: boundTextOrRefuse(time, SCHEDULE_ITEM_TIME),
        label: boundTextOrRefuse(label, SCHEDULE_ITEM_LABEL),
    })
}

/** Puts an item in front of another one of its event, or at the end for `null`. */
export async function moveScheduleItem(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    scheduleItemId: Id<'event_schedule_item'>,
    beforeItemId: Id<'event_schedule_item'> | null
) {
    const { eventId } = await requireScheduleItem(
        ctx,
        organizationId,
        scheduleItemId
    )
    const items = await listSchedule(ctx, eventId)
    const order = moveBefore(
        items.map(({ _id }) => _id),
        scheduleItemId,
        beforeItemId
    )

    for (const item of items) {
        const position = order.indexOf(item._id)

        if (item.position !== position) {
            await ctx.db.patch(item._id, { position })
        }
    }
}

export async function removeScheduleItem(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    scheduleItemId: Id<'event_schedule_item'>
) {
    await requireScheduleItem(ctx, organizationId, scheduleItemId)
    await ctx.db.delete(scheduleItemId)
}

export async function deleteSchedule(ctx: MutationCtx, eventId: Id<'event'>) {
    for (const { _id } of await listSchedule(ctx, eventId)) {
        await ctx.db.delete(_id)
    }
}
