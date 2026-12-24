import { RateLimiter, type RateLimitConfig } from '@convex-dev/rate-limiter'
import { components } from '../_generated/api'
import type { ActionCtx, MutationCtx } from '../_generated/server'
import { refuse } from './refuse'

const rateLimiter = new RateLimiter(components.rateLimiter)

export type RateLimit = { name: string; config: RateLimitConfig }

/** Called from a mutation, the spent unit is given back if the mutation fails. */
export async function limitPerKey(
    ctx: MutationCtx | ActionCtx,
    { name, config }: RateLimit,
    key: string
) {
    const { ok } = await rateLimiter.limit(ctx, name, { key, config })

    if (!ok) {
        refuse('RATE_LIMITED', name)
    }
}
