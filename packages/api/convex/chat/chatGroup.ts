import { v } from 'convex/values'
import { adminMutation, adminQuery } from '../lib/functions'
import {
    getBotMode,
    linkGroup,
    listGroups,
    setBotMode,
    unlinkGroup,
} from './chatGroupModel'
import { botMode } from './tables'

/** The groups a watcher has heard from, linked or not. */
export const list = adminQuery({
    args: {},
    handler: async (ctx) => {
        const groups = await listGroups(ctx, ctx.organization._id)

        return groups.map(
            ({ _id, name, externalId, linkedAt, lastMessageAt }) => ({
                _id,
                name: name || externalId,
                isLinked: linkedAt !== undefined,
                lastMessageAt,
            })
        )
    },
})

export const link = adminMutation({
    args: { chatGroupId: v.id('chat_group') },
    handler: async (ctx, { chatGroupId }) => {
        await linkGroup(ctx, ctx.organization._id, chatGroupId)
    },
})

export const unlink = adminMutation({
    args: { chatGroupId: v.id('chat_group') },
    handler: async (ctx, { chatGroupId }) => {
        await unlinkGroup(ctx, ctx.organization._id, chatGroupId)
    },
})

export const readBotMode = adminQuery({
    args: {},
    handler: async (ctx) => getBotMode(ctx, ctx.organization._id),
})

export const changeBotMode = adminMutation({
    args: { mode: botMode },
    handler: async (ctx, { mode }) => {
        await setBotMode(ctx, ctx.organization._id, mode)
    },
})
