// The package's root brings the AI SDK, which a schema may not load.
import { GENERATION_OUTCOMES } from '@looney/ai/generation-record'
import { defineTable } from 'convex/server'
import { v } from 'convex/values'

export const catalogTables = {
    // `legacyId` names the row of the old product a song or setlist came
    // from, so that importing again updates it.
    song: defineTable({
        organizationId: v.id('organization'),
        artist: v.string(),
        title: v.string(),
        genre: v.string(),
        lyrics: v.string(),
        isFavorite: v.boolean(),
        archivedAt: v.optional(v.number()),
        legacyId: v.optional(v.string()),
    })
        .index('by_organizationId_and_archivedAt', [
            'organizationId',
            'archivedAt',
        ])
        .index('by_organizationId_and_legacyId', [
            'organizationId',
            'legacyId',
        ]),

    setlist: defineTable({
        organizationId: v.id('organization'),
        title: v.string(),
        publicId: v.string(),
        isPublic: v.boolean(),
        archivedAt: v.optional(v.number()),
        legacyId: v.optional(v.string()),
    })
        .index('by_publicId', ['publicId'])
        .index('by_organizationId_and_archivedAt', [
            'organizationId',
            'archivedAt',
        ])
        .index('by_organizationId_and_legacyId', [
            'organizationId',
            'legacyId',
        ]),

    // Never points at an archived song.
    setlist_song: defineTable({
        organizationId: v.id('organization'),
        setlistId: v.id('setlist'),
        songId: v.id('song'),
        position: v.number(),
    })
        .index('by_setlistId_and_position', ['setlistId', 'position'])
        .index('by_songId', ['songId']),

    // A request to split words, deleted a day after it was made.
    syllable_check: defineTable({
        organizationId: v.id('organization'),
        lyrics: v.string(),
        state: v.union(
            v.object({ status: v.literal('pending') }),
            v.object({
                status: v.literal('done'),
                splits: v.array(v.string()),
            }),
            v.object({ status: v.literal('failed') })
        ),
    }),

    generation: defineTable({
        organizationId: v.id('organization'),
        harness: v.string(),
        model: v.string(),
        outcome: v.union(
            ...GENERATION_OUTCOMES.map((outcome) => v.literal(outcome))
        ),
        inputTokens: v.number(),
        outputTokens: v.number(),
        durationMs: v.number(),
        error: v.optional(v.string()),
    }).index('by_organizationId', ['organizationId']),
}
