import {
    externalKeyOf,
    type ChatSource,
    type IncomingChatMessage,
} from '@looney/domain/chat'
import type { Doc, Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'

/** False for a message that is stored already. */
export async function storeMessage(
    ctx: MutationCtx,
    { _id: chatGroupId, organizationId }: Doc<'chat_group'>,
    source: ChatSource,
    message: IncomingChatMessage
) {
    const externalKey = externalKeyOf(source, message)
    const known = await ctx.db
        .query('chat_message')
        .withIndex('by_organizationId_and_externalKey', (q) =>
            q
                .eq('organizationId', organizationId)
                .eq('externalKey', externalKey)
        )
        .unique()

    if (known) {
        return false
    }

    await ctx.db.insert('chat_message', {
        organizationId,
        chatGroupId,
        source,
        externalKey,
        senderId: message.senderId,
        senderName: message.senderName,
        sentAt: message.sentAt,
        receivedAt: Date.now(),
        text: message.text,
        quote: message.quote ?? undefined,
        correctsSentAt: message.correctsSentAt ?? undefined,
        attachments: message.attachments,
    })

    return true
}

/** In the order they arrived, which a late one does not share with its time. */
export async function listFreshMessages(
    ctx: QueryCtx,
    { _id, readUpTo = 0 }: Doc<'chat_group'>,
    count: number
) {
    return ctx.db
        .query('chat_message')
        .withIndex('by_chatGroupId', (q) =>
            q.eq('chatGroupId', _id).gt('_creationTime', readUpTo)
        )
        .take(count)
}

/** The last ones ahead of the fresh ones, in the order they arrived. */
export async function listEarlierMessages(
    ctx: QueryCtx,
    { _id, readUpTo = 0 }: Doc<'chat_group'>,
    count: number
) {
    const messages = await ctx.db
        .query('chat_message')
        .withIndex('by_chatGroupId', (q) =>
            q.eq('chatGroupId', _id).lte('_creationTime', readUpTo)
        )
        .order('desc')
        .take(count)

    return messages.reverse()
}

export async function getLastMessage(
    ctx: QueryCtx,
    chatGroupId: Id<'chat_group'>
) {
    return ctx.db
        .query('chat_message')
        .withIndex('by_chatGroupId', (q) => q.eq('chatGroupId', chatGroupId))
        .order('desc')
        .first()
}

export async function getMessages(ctx: QueryCtx, ids: Id<'chat_message'>[]) {
    const messages = await Promise.all(ids.map((id) => ctx.db.get(id)))

    return messages.filter((message) => message !== null)
}
