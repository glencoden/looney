import type { Id } from '../_generated/dataModel'
import type { MutationCtx } from '../lib/context'
import { eraseGenerationsOfTestTurn } from '../generation/generationModel'
import { listGroups, stopWaiting } from './chatGroupModel'
import { listSenders } from './chatSenderModel'

async function eraseGroup(ctx: MutationCtx, chatGroupId: Id<'chat_group'>) {
    const messages = await ctx.db
        .query('chat_message')
        .withIndex('by_chatGroupId', (q) => q.eq('chatGroupId', chatGroupId))
        .collect()
    const turns = await ctx.db
        .query('chat_bot_turn')
        .withIndex('by_chatGroupId', (q) => q.eq('chatGroupId', chatGroupId))
        .collect()

    for (const { _id } of turns) {
        const calls = await ctx.db
            .query('chat_bot_call')
            .withIndex('by_botTurnId', (q) => q.eq('botTurnId', _id))
            .collect()

        for (const call of calls) {
            await ctx.db.delete(call._id)
        }

        await eraseGenerationsOfTestTurn(ctx, _id)
        await ctx.db.delete(_id)
    }

    for (const { _id } of messages) {
        await ctx.db.delete(_id)
    }

    await ctx.db.delete(chatGroupId)
}

/** Whatever carries the name of the run: groups, senders and ingest secrets. */
export async function eraseChatOfTestRun(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    run: string
) {
    const secrets = await ctx.db
        .query('chat_ingest_secret')
        .withIndex('by_organizationId_and_revokedAt', (q) =>
            q.eq('organizationId', organizationId)
        )
        .collect()

    for (const group of await listGroups(ctx, organizationId)) {
        if (group.name.includes(run)) {
            await stopWaiting(ctx, group)
            await eraseGroup(ctx, group._id)
        }
    }

    for (const { _id, name } of secrets) {
        if (name.includes(run)) {
            await ctx.db.delete(_id)
        }
    }

    for (const { _id, name, externalId } of await listSenders(
        ctx,
        organizationId
    )) {
        if (name.includes(run) || externalId.includes(run)) {
            await ctx.db.delete(_id)
        }
    }
}
