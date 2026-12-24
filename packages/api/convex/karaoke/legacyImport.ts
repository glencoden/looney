import { v } from 'convex/values'
import { internalMutation, internalQuery } from '../_generated/server'
import { requireOrganizationBySlug } from '../organization/organizationModel'
import {
    importLip,
    importSession,
    LEGACY_LIP_STATUSES,
} from './legacyImportModel'

// Called by scripts/migrate-from-postgres.mjs, after the songs and setlists.
// Importing the same rows again updates them.

const instantOrNull = v.union(v.number(), v.null())

export const importSessions = internalMutation({
    args: {
        organizationSlug: v.string(),
        rows: v.array(
            v.object({
                legacyId: v.string(),
                title: v.string(),
                setlistLegacyId: v.union(v.string(), v.null()),
                startsAt: v.number(),
                endsAt: v.number(),
                hideFavorites: v.boolean(),
            })
        ),
    },
    handler: async (ctx, { organizationSlug, rows }) => {
        const { _id } = await requireOrganizationBySlug(ctx, organizationSlug)

        for (const row of rows) {
            await importSession(ctx, _id, row)
        }
    },
})

export const importLips = internalMutation({
    args: {
        organizationSlug: v.string(),
        rows: v.array(
            v.object({
                legacyId: v.string(),
                sessionLegacyId: v.string(),
                songLegacyId: v.string(),
                singerName: v.string(),
                status: v.union(
                    ...LEGACY_LIP_STATUSES.map((status) => v.literal(status))
                ),
                position: v.number(),
                isDemo: v.boolean(),
                createdAt: v.number(),
                upNextAt: instantOrNull,
                liveAt: instantOrNull,
                sungAt: instantOrNull,
                noShowAt: instantOrNull,
                withdrawnAt: instantOrNull,
            })
        ),
    },
    handler: async (ctx, { organizationSlug, rows }) => {
        const { _id } = await requireOrganizationBySlug(ctx, organizationSlug)

        for (const row of rows) {
            await importLip(ctx, _id, row)
        }
    },
})

/** What of the import is there now. */
export const count = internalQuery({
    args: { organizationSlug: v.string() },
    handler: async (ctx, { organizationSlug }) => {
        const { _id } = await requireOrganizationBySlug(ctx, organizationSlug)
        const sessions = await ctx.db
            .query('session')
            .withIndex('by_organizationId_and_legacyId', (q) =>
                q.eq('organizationId', _id).gt('legacyId', undefined)
            )
            .collect()
        const lips = await ctx.db
            .query('lip')
            .withIndex('by_organizationId_and_legacyId', (q) =>
                q.eq('organizationId', _id).gt('legacyId', undefined)
            )
            .collect()
        const lipsByStatus: Record<string, number> = {}

        for (const { status } of lips) {
            lipsByStatus[status] = (lipsByStatus[status] ?? 0) + 1
        }

        return {
            sessions: sessions.length,
            lips: lips.length,
            demoLips: lips.filter(({ isDemo }) => isDemo).length,
            lipsByStatus,
        }
    },
})
