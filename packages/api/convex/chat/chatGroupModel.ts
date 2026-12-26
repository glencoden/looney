import type {
    BotMode,
    ChatSource,
    IncomingChatMessage,
} from '@looney/domain/chat'
import type { Doc, Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { refuse } from '../lib/refuse'
import { getLastMessage } from './chatMessageModel'

/** Bounds what a watcher that is in many groups leaves here. */
const GROUPS_PER_ORGANIZATION = 100

/** The one heard from last comes first. */
export async function listGroups(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    const groups = await ctx.db
        .query('chat_group')
        .withIndex('by_organizationId_and_linkedAt', (q) =>
            q.eq('organizationId', organizationId)
        )
        .collect()

    return groups.sort((a, b) => b.lastMessageAt - a.lastMessageAt)
}

async function requireGroup(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    chatGroupId: Id<'chat_group'>
) {
    const group = await ctx.db.get(chatGroupId)

    return group?.organizationId === organizationId
        ? group
        : refuse('NOT_FOUND')
}

/** Null for a group beyond those an organization can have. */
export async function noteGroup(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    source: ChatSource,
    { groupId, groupName, sentAt }: IncomingChatMessage
) {
    const group = await ctx.db
        .query('chat_group')
        .withIndex('by_organizationId_and_source_and_externalId', (q) =>
            q
                .eq('organizationId', organizationId)
                .eq('source', source)
                .eq('externalId', groupId)
        )
        .unique()

    if (group) {
        const lastMessageAt = Math.max(group.lastMessageAt, sentAt)
        const name = groupName || group.name

        await ctx.db.patch(group._id, { name, lastMessageAt })

        return { ...group, name, lastMessageAt }
    }

    const groups = await listGroups(ctx, organizationId)

    if (groups.length >= GROUPS_PER_ORGANIZATION) {
        return null
    }

    return ctx.db.get(
        await ctx.db.insert('chat_group', {
            organizationId,
            source,
            externalId: groupId,
            name: groupName,
            lastMessageAt: sentAt,
        })
    )
}

export async function stopWaiting(
    ctx: MutationCtx,
    { _id, waiting }: Doc<'chat_group'>
) {
    if (waiting) {
        await ctx.scheduler.cancel(waiting.wakeId)
        await ctx.db.patch(_id, { waiting: undefined })
    }
}

/** The bot will never look into what has been said so far. */
export async function skipToNow(ctx: MutationCtx, group: Doc<'chat_group'>) {
    const last = await getLastMessage(ctx, group._id)

    await stopWaiting(ctx, group)
    await ctx.db.patch(group._id, { readUpTo: last?._creationTime })
}

export async function linkGroup(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    chatGroupId: Id<'chat_group'>
) {
    const group = await requireGroup(ctx, organizationId, chatGroupId)

    if (group.linkedAt === undefined) {
        await skipToNow(ctx, group)
        await ctx.db.patch(chatGroupId, { linkedAt: Date.now() })
    }
}

/** What was stored stays. Nothing more is stored. */
export async function unlinkGroup(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    chatGroupId: Id<'chat_group'>
) {
    const group = await requireGroup(ctx, organizationId, chatGroupId)

    await stopWaiting(ctx, group)
    await ctx.db.patch(chatGroupId, { linkedAt: undefined })
}

async function getBotSetting(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    return ctx.db
        .query('chat_bot_setting')
        .withIndex('by_organizationId', (q) =>
            q.eq('organizationId', organizationId)
        )
        .unique()
}

export async function getBotMode(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
): Promise<BotMode> {
    return (await getBotSetting(ctx, organizationId))?.mode ?? 'off'
}

/** Switched on, the bot starts with what is said from then on. */
export async function setBotMode(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    mode: BotMode
) {
    const setting = await getBotSetting(ctx, organizationId)

    if (setting) {
        await ctx.db.patch(setting._id, { mode })
    } else {
        await ctx.db.insert('chat_bot_setting', { organizationId, mode })
    }

    if (mode === 'off') {
        for (const group of await listGroups(ctx, organizationId)) {
            await skipToNow(ctx, group)
        }
    }
}
