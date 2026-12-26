import type { ChatSource, IncomingChatMessage } from '@looney/domain/chat'
import type { Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { refuse } from '../lib/refuse'
import { getMembership } from '../organization/membershipModel'

/** In no telling order. */
export async function listSenders(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    return ctx.db
        .query('chat_sender')
        .withIndex('by_organizationId_and_source_and_externalId', (q) =>
            q.eq('organizationId', organizationId)
        )
        .collect()
}

/** Keeps the name up to date, and who the sender is. */
export async function noteSender(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    source: ChatSource,
    { senderId, senderName }: IncomingChatMessage
) {
    const sender = await ctx.db
        .query('chat_sender')
        .withIndex('by_organizationId_and_source_and_externalId', (q) =>
            q
                .eq('organizationId', organizationId)
                .eq('source', source)
                .eq('externalId', senderId)
        )
        .unique()

    if (!sender) {
        await ctx.db.insert('chat_sender', {
            organizationId,
            source,
            externalId: senderId,
            name: senderName,
        })
    } else if (senderName !== '' && senderName !== sender.name) {
        await ctx.db.patch(sender._id, { name: senderName })
    }
}

/** Null takes the member back. */
export async function setSenderMember(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    chatSenderId: Id<'chat_sender'>,
    userId: Id<'user'> | null
) {
    const sender = await ctx.db.get(chatSenderId)

    if (sender?.organizationId !== organizationId) {
        refuse('NOT_FOUND')
    }

    if (userId && !(await getMembership(ctx, organizationId, userId))) {
        refuse('NOT_A_MEMBER')
    }

    await ctx.db.patch(chatSenderId, { userId: userId ?? undefined })
}

/** For a person whose row is about to go. */
export async function forgetMemberOfSenders(
    ctx: MutationCtx,
    userId: Id<'user'>
) {
    const senders = await ctx.db
        .query('chat_sender')
        .withIndex('by_userId', (q) => q.eq('userId', userId))
        .collect()

    for (const { _id } of senders) {
        await ctx.db.patch(_id, { userId: undefined })
    }
}
