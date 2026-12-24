import { LIP_OUTCOMES } from '@looney/domain/analytics'
import { defineTable } from 'convex/server'
import { v } from 'convex/values'

const lipTally = Object.fromEntries(
    LIP_OUTCOMES.map((outcome) => [outcome, v.number()])
) as Record<(typeof LIP_OUTCOMES)[number], ReturnType<typeof v.number>>

export const analyticsTables = {
    /**
     * What a session that has ended adds to every sum, so that a period reads
     * one row per session instead of its lips. Written once, as nothing about
     * the lips of an ended session changes.
     */
    session_digest: defineTable({
        organizationId: v.id('organization'),
        sessionId: v.id('session'),
        startsAt: v.number(),
        lips: v.object(lipTally),
        waits: v.object({
            count: v.number(),
            totalMs: v.number(),
            longestMs: v.number(),
        }),
        signUpsByHalfHour: v.array(v.number()),
        guests: v.union(
            v.object({ joined: v.number(), signedUp: v.number() }),
            v.null()
        ),
        songs: v.array(v.object({ songId: v.id('song'), ...lipTally })),
    })
        .index('by_sessionId', ['sessionId'])
        .index('by_organizationId_and_startsAt', [
            'organizationId',
            'startsAt',
        ]),
}
