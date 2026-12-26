import type { GenerationRecord } from '@looney/ai'
import type { Id } from '../_generated/dataModel'
import type { MutationCtx } from '../lib/context'

export async function recordGeneration(
    ctx: MutationCtx,
    generation: GenerationRecord & {
        organizationId: Id<'organization'>
        botTurnId?: Id<'chat_bot_turn'>
    }
) {
    await ctx.db.insert('generation', generation)
}

export async function eraseGenerationsOfTestTurn(
    ctx: MutationCtx,
    botTurnId: Id<'chat_bot_turn'>
) {
    const generations = await ctx.db
        .query('generation')
        .withIndex('by_botTurnId', (q) => q.eq('botTurnId', botTurnId))
        .collect()

    for (const { _id } of generations) {
        await ctx.db.delete(_id)
    }
}
