// The package's root brings the AI SDK, which a schema may not load.
import { GENERATION_OUTCOMES } from '@looney/ai/generation-record'
import { defineTable } from 'convex/server'
import { v } from 'convex/values'

export const generationTables = {
    // Append-only, one row per request to a model.
    generation: defineTable({
        organizationId: v.id('organization'),
        /** The turn of the bot it was made for, if any. */
        botTurnId: v.optional(v.id('chat_bot_turn')),
        harness: v.string(),
        model: v.string(),
        outcome: v.union(
            ...GENERATION_OUTCOMES.map((outcome) => v.literal(outcome))
        ),
        inputTokens: v.number(),
        outputTokens: v.number(),
        durationMs: v.number(),
        costUsd: v.optional(v.number()),
        error: v.optional(v.string()),
    })
        .index('by_organizationId', ['organizationId'])
        .index('by_botTurnId', ['botTurnId']),
}
