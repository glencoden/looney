import {
    SCHEDULE_ITEM_LABEL,
    SCHEDULE_ITEM_TIME,
    type ScheduleItemContent,
} from '@looney/domain/event'
import { moveBefore } from '@looney/domain/ordering'
import type { Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { boundTextOrRefuse, refuse } from '../lib/refuse'
import {
    addItem,
    editItem,
    listScheduleItems,
    moveItem,
    removeItem,
    type EventActor,
} from './eventLedger'
import { getEvent, requireEvent } from './eventModel'

/** With its event. An item of a deleted event is as gone as the event. */
async function requireScheduleItem(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    scheduleItemId: Id<'event_schedule_item'>
) {
    const item = await ctx.db.get(scheduleItemId)
    const event = item && (await getEvent(ctx, organizationId, item.eventId))

    return event ? { item, event } : refuse('NOT_FOUND')
}

function boundItem({ time, label }: ScheduleItemContent): ScheduleItemContent {
    return {
        time: boundTextOrRefuse(time, SCHEDULE_ITEM_TIME),
        label: boundTextOrRefuse(label, SCHEDULE_ITEM_LABEL),
    }
}

/** In front of another item of the event, or at the end for `null`. */
export async function addScheduleItem(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    actor: EventActor,
    eventId: Id<'event'>,
    content: ScheduleItemContent,
    beforeItemId: Id<'event_schedule_item'> | null = null
) {
    const event = await requireEvent(ctx, organizationId, eventId)
    const items = await listScheduleItems(ctx, eventId)
    const anchor = items.findIndex(({ _id }) => _id === beforeItemId)

    return addItem(
        ctx,
        event,
        actor,
        anchor === -1 ? items.length : anchor,
        boundItem(content)
    )
}

/** Keeps the time or label it is not given. */
export async function updateScheduleItem(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    actor: EventActor,
    scheduleItemId: Id<'event_schedule_item'>,
    { time, label }: Partial<ScheduleItemContent>
) {
    const { item, event } = await requireScheduleItem(
        ctx,
        organizationId,
        scheduleItemId
    )

    await editItem(
        ctx,
        event,
        actor,
        item,
        boundItem({ time: time ?? item.time, label: label ?? item.label })
    )
}

/** Puts an item in front of another one of its event, or at the end for `null`. */
export async function moveScheduleItem(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    actor: EventActor,
    scheduleItemId: Id<'event_schedule_item'>,
    beforeItemId: Id<'event_schedule_item'> | null
) {
    const { item, event } = await requireScheduleItem(
        ctx,
        organizationId,
        scheduleItemId
    )
    const items = await listScheduleItems(ctx, event._id)
    const order = moveBefore(
        items.map(({ _id }) => _id),
        scheduleItemId,
        beforeItemId
    )

    await moveItem(ctx, event, actor, item, items, order)
}

export async function removeScheduleItem(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    actor: EventActor,
    scheduleItemId: Id<'event_schedule_item'>
) {
    const { item, event } = await requireScheduleItem(
        ctx,
        organizationId,
        scheduleItemId
    )

    await removeItem(ctx, event, actor, item)
}
