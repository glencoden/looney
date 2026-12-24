import type { GenerationRecord } from '@looney/ai'
import { SONG_LYRICS } from '@looney/domain/catalog'
import { internal } from '../_generated/api'
import type { Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'
import { limitPerKey, type RateLimit } from '../lib/rateLimit'
import { boundTextOrRefuse } from '../lib/refuse'

const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS

/** Past what both attempts of the model call may take. */
const GIVE_UP_AFTER_MS = 5 * MINUTE_MS
const DELETE_AFTER_MS = 24 * HOUR_MS

const CHECKS_PER_ORGANIZATION: RateLimit = {
    name: 'syllableCheck',
    config: { kind: 'token bucket', rate: 30, period: HOUR_MS, capacity: 10 },
}

export async function claimSyllableCheck(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    lyrics: string
) {
    await limitPerKey(ctx, CHECKS_PER_ORGANIZATION, organizationId)

    const syllableCheckId = await ctx.db.insert('syllable_check', {
        organizationId,
        lyrics: boundTextOrRefuse(lyrics, SONG_LYRICS),
        state: { status: 'pending' },
    })

    await ctx.scheduler.runAfter(0, internal.catalog.syllableCheck.run, {
        syllableCheckId,
    })
    // An action that dies reports nothing.
    await ctx.scheduler.runAfter(
        GIVE_UP_AFTER_MS,
        internal.catalog.syllableCheck.settle,
        { syllableCheckId, splits: null }
    )
    await ctx.scheduler.runAfter(
        DELETE_AFTER_MS,
        internal.catalog.syllableCheck.expire,
        { syllableCheckId }
    )

    return syllableCheckId
}

/** Null for a check that has expired or belongs to another organization. */
export async function getSyllableCheckState(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    syllableCheckId: Id<'syllable_check'>
) {
    const check = await ctx.db.get(syllableCheckId)

    return check?.organizationId === organizationId ? check.state : null
}

/** The first outcome stands. */
export async function settleSyllableCheck(
    ctx: MutationCtx,
    syllableCheckId: Id<'syllable_check'>,
    splits: string[] | null
) {
    const check = await ctx.db.get(syllableCheckId)

    if (check?.state.status === 'pending') {
        await ctx.db.patch(syllableCheckId, {
            state: splits ? { status: 'done', splits } : { status: 'failed' },
        })
    }
}

export async function recordGeneration(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    generation: GenerationRecord
) {
    await ctx.db.insert('generation', { organizationId, ...generation })
}
