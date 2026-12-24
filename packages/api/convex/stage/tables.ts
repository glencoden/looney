import { STEP_CAUSES } from '@looney/domain/stage'
import { defineTable } from 'convex/server'
import { v } from 'convex/values'

const songInLog = v.object({
    lipId: v.union(v.string(), v.null()),
    songId: v.string(),
    artist: v.string(),
    title: v.string(),
})

export const stageTables = {
    stage_key: defineTable({
        organizationId: v.id('organization'),
        /** Tells an admin which computer holds it. */
        name: v.string(),
        keyHash: v.string(),
        revokedAt: v.optional(v.number()),
    })
        .index('by_keyHash', ['keyHash'])
        .index('by_organizationId_and_revokedAt', [
            'organizationId',
            'revokedAt',
        ]),

    /** A stretch of one tool's log, without the log itself. */
    stage_diagnostic_batch: defineTable({
        organizationId: v.id('organization'),
        stageKeyId: v.id('stage_key'),
        /** Absent for what the tool recorded while it showed no session. */
        sessionId: v.optional(v.id('session')),
        machineId: v.string(),
        /** One start of the tool. `seq` counts within it. */
        runId: v.string(),
        version: v.string(),
        system: v.string(),
        firstSeq: v.number(),
        lastSeq: v.number(),
        firstAt: v.number(),
        lastAt: v.number(),
        summary: v.object({
            datagrams: v.number(),
            notes: v.number(),
            mismatches: v.number(),
            tornPhases: v.number(),
            pauses: v.number(),
            longestPauseMs: v.number(),
            steps: v.object(
                Object.fromEntries(
                    STEP_CAUSES.map((cause) => [cause, v.number()])
                ) as Record<
                    (typeof STEP_CAUSES)[number],
                    ReturnType<typeof v.number>
                >
            ),
            idleNotes: v.number(),
            errors: v.number(),
            disconnects: v.number(),
        }),
        /** The songs that came on, and null where one left the screen. */
        songs: v.array(
            v.object({
                seq: v.number(),
                at: v.number(),
                song: v.union(songInLog, v.null()),
            })
        ),
    })
        .index('by_stageKeyId_and_runId_and_firstSeq', [
            'stageKeyId',
            'runId',
            'firstSeq',
        ])
        .index('by_stageKeyId', ['stageKeyId'])
        .index('by_sessionId_and_firstAt', ['sessionId', 'firstAt'])
        .index('by_sessionId_and_runId_and_firstSeq', [
            'sessionId',
            'runId',
            'firstSeq',
        ]),

    /** Apart from its batch, so that a summary reads no log. */
    stage_diagnostic_log: defineTable({
        organizationId: v.id('organization'),
        batchId: v.id('stage_diagnostic_batch'),
        /** Lines of `ToolLogEntry`. */
        text: v.string(),
    }).index('by_batchId', ['batchId']),
}
