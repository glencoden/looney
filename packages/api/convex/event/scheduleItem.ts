import { v } from 'convex/values'
import { memberMutation } from '../lib/functions'
import { actorOf } from './actor'
import {
    addScheduleItem,
    moveScheduleItem,
    removeScheduleItem,
    updateScheduleItem,
} from './scheduleItemModel'

const scheduleItemId = v.id('event_schedule_item')

export const add = memberMutation({
    args: { eventId: v.id('event'), time: v.string(), label: v.string() },
    handler: async (ctx, { eventId, ...item }) => {
        await addScheduleItem(
            ctx,
            ctx.organization._id,
            actorOf(ctx),
            eventId,
            item
        )
    },
})

export const update = memberMutation({
    args: { scheduleItemId, time: v.string(), label: v.string() },
    handler: async (ctx, { scheduleItemId, ...item }) => {
        await updateScheduleItem(
            ctx,
            ctx.organization._id,
            actorOf(ctx),
            scheduleItemId,
            item
        )
    },
})

export const move = memberMutation({
    args: { scheduleItemId, beforeItemId: v.union(scheduleItemId, v.null()) },
    handler: async (ctx, { scheduleItemId, beforeItemId }) => {
        await moveScheduleItem(
            ctx,
            ctx.organization._id,
            actorOf(ctx),
            scheduleItemId,
            beforeItemId
        )
    },
})

export const remove = memberMutation({
    args: { scheduleItemId },
    handler: async (ctx, { scheduleItemId }) => {
        await removeScheduleItem(
            ctx,
            ctx.organization._id,
            actorOf(ctx),
            scheduleItemId
        )
    },
})
