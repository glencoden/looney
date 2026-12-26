import { addTallies, digestSession, emptyTally } from '@looney/domain/analytics'
import type { PaginationOptions } from 'convex/server'
import type { Doc, Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { listGuests } from '../karaoke/guestModel'
import { listSessionLips } from '../karaoke/lipModel'
import { paginatePastSessions } from '../karaoke/sessionModel'

/** A digest holds a tally per song asked for, so this many fit in one query. */
const SESSIONS_PER_PERIOD = 500

async function getSessionDigest(ctx: QueryCtx, sessionId: Id<'session'>) {
    return ctx.db
        .query('session_digest')
        .withIndex('by_sessionId', (q) => q.eq('sessionId', sessionId))
        .unique()
}

export async function deleteSessionDigest(
    ctx: MutationCtx,
    sessionId: Id<'session'>
) {
    const digest = await getSessionDigest(ctx, sessionId)

    if (digest) {
        await ctx.db.delete(digest._id)
    }
}

/** Writing it again replaces it. Does nothing for a session that is open. */
export async function writeSessionDigest(
    ctx: MutationCtx,
    sessionId: Id<'session'>
) {
    const session = await ctx.db.get(sessionId)

    if (session?.endedAt === undefined) {
        return
    }

    const isOfOldProduct = session.legacyId !== undefined
    const digest = {
        organizationId: session.organizationId,
        sessionId,
        startsAt: session.startsAt,
        ...digestSession(
            await listSessionLips(ctx, sessionId),
            isOfOldProduct ? null : (await listGuests(ctx, sessionId)).length
        ),
    }
    const existing = await getSessionDigest(ctx, sessionId)

    if (existing) {
        await ctx.db.replace(existing._id, digest)
    } else {
        await ctx.db.insert('session_digest', digest)
    }
}

export async function writePastSessionDigests(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    paginationOpts: PaginationOptions
) {
    const { page, isDone, continueCursor } = await paginatePastSessions(
        ctx,
        organizationId,
        paginationOpts
    )

    for (const { _id } of page) {
        await writeSessionDigest(ctx, _id)
    }

    return { written: page.length, isDone, continueCursor }
}

/**
 * The sessions that started in a period, the latest first, from `from` on and
 * before `until`. With more than fit, the latest ones.
 */
export async function listSessionDigests(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    { from, until }: { from: number | null; until: number | null }
): Promise<{ digests: Doc<'session_digest'>[]; hasMore: boolean }> {
    const digests = await ctx.db
        .query('session_digest')
        .withIndex('by_organizationId_and_startsAt', (q) =>
            q
                .eq('organizationId', organizationId)
                .gte('startsAt', from ?? -Infinity)
                .lt('startsAt', until ?? Infinity)
        )
        .order('desc')
        .take(SESSIONS_PER_PERIOD + 1)

    return {
        digests: digests.slice(0, SESSIONS_PER_PERIOD),
        hasMore: digests.length > SESSIONS_PER_PERIOD,
    }
}

/** What the digests of the imported sessions add up to. */
export async function sumImportedDigests(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    let sessions = 0
    let lips = emptyTally()

    const { digests } = await listSessionDigests(ctx, organizationId, {
        from: null,
        until: null,
    })

    for (const digest of digests) {
        const session = await ctx.db.get(digest.sessionId)

        if (session?.legacyId !== undefined) {
            sessions += 1
            lips = addTallies(lips, digest.lips)
        }
    }

    return { sessions, lips }
}
