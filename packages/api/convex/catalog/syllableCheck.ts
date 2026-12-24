import { hyphenateLyrics } from '@looney/ai'
import { v } from 'convex/values'
import { internal } from '../_generated/api'
import {
    internalAction,
    internalMutation,
    internalQuery,
} from '../_generated/server'
import { requireEnv } from '../lib/env'
import { adminMutation, adminQuery } from '../lib/functions'
import { catalogTables } from './tables'
import {
    claimSyllableCheck,
    recordGeneration,
    settleSyllableCheck,
} from './syllableCheckModel'

export const request = adminMutation({
    args: { lyrics: v.string() },
    handler: async (ctx, { lyrics }) =>
        claimSyllableCheck(ctx, ctx.organization._id, lyrics),
})

/** Null once it has expired. */
export const get = adminQuery({
    args: { syllableCheckId: v.id('syllable_check') },
    handler: async (ctx, { syllableCheckId }) => {
        const check = await ctx.db.get(syllableCheckId)

        return check?.organizationId === ctx.organization._id
            ? check.state
            : null
    },
})

export const read = internalQuery({
    args: { syllableCheckId: v.id('syllable_check') },
    handler: async (ctx, { syllableCheckId }) => ctx.db.get(syllableCheckId),
})

export const run = internalAction({
    args: { syllableCheckId: v.id('syllable_check') },
    handler: async (ctx, { syllableCheckId }) => {
        const check = await ctx.runQuery(internal.catalog.syllableCheck.read, {
            syllableCheckId,
        })

        if (!check) {
            return
        }

        const splits = await hyphenateLyrics({
            lyrics: check.lyrics,
            apiKey: requireEnv('AI_GATEWAY_API_KEY'),
            store: {
                record: (generation) =>
                    ctx.runMutation(internal.catalog.syllableCheck.record, {
                        organizationId: check.organizationId,
                        ...generation,
                    }),
            },
        })

        await ctx.runMutation(internal.catalog.syllableCheck.settle, {
            syllableCheckId,
            splits,
        })
    },
})

export const record = internalMutation({
    args: catalogTables.generation.validator.fields,
    handler: async (ctx, { organizationId, ...generation }) => {
        await recordGeneration(ctx, organizationId, generation)
    },
})

export const settle = internalMutation({
    args: {
        syllableCheckId: v.id('syllable_check'),
        splits: v.union(v.array(v.string()), v.null()),
    },
    handler: async (ctx, { syllableCheckId, splits }) => {
        await settleSyllableCheck(ctx, syllableCheckId, splits)
    },
})

export const expire = internalMutation({
    args: { syllableCheckId: v.id('syllable_check') },
    handler: async (ctx, { syllableCheckId }) => {
        if (await ctx.db.get(syllableCheckId)) {
            await ctx.db.delete(syllableCheckId)
        }
    },
})
