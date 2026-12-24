import { MINUTE } from '@convex-dev/rate-limiter'
import { GUEST_FEEDBACK } from '@looney/domain/karaoke'
import type { Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'
import { limitPerKey, type RateLimit } from '../lib/rateLimit'
import { boundTextOrRefuse, refuse } from '../lib/refuse'
import { hashSecret, mintSecret } from '../lib/secret'
import { getSessionByJoinCode, refuseIfEnded } from './sessionModel'

/** Room for a whole hall that scans the code at once. */
const GUESTS_PER_SESSION: RateLimit = {
    name: 'guestPerSession',
    config: {
        kind: 'token bucket',
        rate: 120,
        period: MINUTE,
        capacity: 300,
    },
}

export async function getGuestByToken(ctx: QueryCtx, token: string) {
    const tokenHash = await hashSecret(token)

    return ctx.db
        .query('guest')
        .withIndex('by_tokenHash', (q) => q.eq('tokenHash', tokenHash))
        .unique()
}

/**
 * Gives the token that identifies the guest from now on: the one given, where
 * it names a guest of this session, else that of a new guest.
 */
export async function joinSession(
    ctx: MutationCtx,
    { joinCode, guestToken }: { joinCode: string; guestToken?: string }
) {
    const session =
        (await getSessionByJoinCode(ctx, joinCode)) ?? refuse('NOT_FOUND')
    const guest = guestToken ? await getGuestByToken(ctx, guestToken) : null

    if (guestToken && guest?.sessionId === session._id) {
        return guestToken
    }

    refuseIfEnded(session)
    await limitPerKey(ctx, GUESTS_PER_SESSION, session._id)

    const token = mintSecret()

    await ctx.db.insert('guest', {
        organizationId: session.organizationId,
        sessionId: session._id,
        tokenHash: await hashSecret(token),
        feedback: '',
    })

    return token
}

export async function setGuestFeedback(
    ctx: MutationCtx,
    guestId: Id<'guest'>,
    feedback: string
) {
    await ctx.db.patch(guestId, {
        feedback: boundTextOrRefuse(feedback, GUEST_FEEDBACK),
    })
}

/** Beyond any hall, and what one query can read with all their feedback. */
const LISTED_GUESTS = 2000

export async function listGuests(ctx: QueryCtx, sessionId: Id<'session'>) {
    return ctx.db
        .query('guest')
        .withIndex('by_sessionId', (q) => q.eq('sessionId', sessionId))
        .take(LISTED_GUESTS)
}

export async function deleteGuests(ctx: MutationCtx, sessionId: Id<'session'>) {
    const guests = await ctx.db
        .query('guest')
        .withIndex('by_sessionId', (q) => q.eq('sessionId', sessionId))
        .collect()

    for (const { _id } of guests) {
        await ctx.db.delete(_id)
    }
}
