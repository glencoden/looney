import { LIP_STATUSES, QUEUED_LIP_STATUSES } from '@looney/domain/karaoke'
import { defineTable } from 'convex/server'
import { v } from 'convex/values'

export const queuedLipStatus = v.union(
    ...QUEUED_LIP_STATUSES.map((status) => v.literal(status))
)

export const karaokeTables = {
    session: defineTable({
        organizationId: v.id('organization'),
        title: v.string(),
        /** May be archived by now. Absent where the old product had lost it. */
        setlistId: v.optional(v.id('setlist')),
        eventId: v.optional(v.id('event')),
        /** The public id in the join link. It lets anyone become a guest. */
        joinCode: v.string(),
        startsAt: v.number(),
        endedAt: v.optional(v.number()),
        hideFavorites: v.boolean(),
        /** The stage screen starts the live lip's lyrics over when it changes. */
        lyricsResetAt: v.optional(v.number()),
        legacyId: v.optional(v.string()),
    })
        .index('by_joinCode', ['joinCode'])
        .index('by_eventId', ['eventId'])
        .index('by_organizationId_and_endedAt', ['organizationId', 'endedAt'])
        .index('by_organizationId_and_legacyId', [
            'organizationId',
            'legacyId',
        ]),

    guest: defineTable({
        organizationId: v.id('organization'),
        sessionId: v.id('session'),
        tokenHash: v.string(),
        /** Empty until the guest writes some. */
        feedback: v.string(),
    })
        .index('by_tokenHash', ['tokenHash'])
        .index('by_sessionId', ['sessionId']),

    lip: defineTable({
        organizationId: v.id('organization'),
        sessionId: v.id('session'),
        /** May be archived by now. */
        songId: v.id('song'),
        /** Absent on a demo lip and on one of the old product. */
        guestId: v.optional(v.id('guest')),
        singerName: v.string(),
        status: v.union(...LIP_STATUSES.map((status) => v.literal(status))),
        /** Orders the lips of one queued status. Means nothing in the others. */
        position: v.number(),
        isDemo: v.boolean(),
        createdAt: v.number(),
        // When it last took each status. Those of the old product have gaps.
        upNextAt: v.optional(v.number()),
        liveAt: v.optional(v.number()),
        sungAt: v.optional(v.number()),
        noShowAt: v.optional(v.number()),
        withdrawnAt: v.optional(v.number()),
        /** Where undoing a member's withdrawal puts it. A guest's is final. */
        withdrawnFrom: v.optional(queuedLipStatus),
        legacyId: v.optional(v.string()),
    })
        .index('by_sessionId_and_status_and_position', [
            'sessionId',
            'status',
            'position',
        ])
        .index('by_guestId', ['guestId'])
        .index('by_organizationId_and_legacyId', [
            'organizationId',
            'legacyId',
        ]),
}
