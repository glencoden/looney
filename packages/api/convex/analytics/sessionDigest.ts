import { paginationOptsValidator } from 'convex/server'
import { v } from 'convex/values'
import { internalMutation, internalQuery } from '../_generated/server'
import { requireOrganizationBySlug } from '../organization/organizationModel'
import {
    sumImportedDigests,
    writePastSessionDigests,
    writeSessionDigest,
} from './sessionDigestModel'

export const write = internalMutation({
    args: { sessionId: v.id('session') },
    handler: async (ctx, { sessionId }) => {
        await writeSessionDigest(ctx, sessionId)
    },
})

// The two below are called by scripts/migrate-from-postgres.mjs, after the lips.

/** One page of the past sessions. Call it again with `continueCursor`. */
export const backfill = internalMutation({
    args: {
        organizationSlug: v.string(),
        paginationOpts: paginationOptsValidator,
    },
    handler: async (ctx, { organizationSlug, paginationOpts }) => {
        const { _id } = await requireOrganizationBySlug(ctx, organizationSlug)

        return writePastSessionDigests(ctx, _id, paginationOpts)
    },
})

export const sumImported = internalQuery({
    args: { organizationSlug: v.string() },
    handler: async (ctx, { organizationSlug }) => {
        const { _id } = await requireOrganizationBySlug(ctx, organizationSlug)

        return sumImportedDigests(ctx, _id)
    },
})
