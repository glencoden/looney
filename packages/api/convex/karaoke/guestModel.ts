import { MINUTE } from '@convex-dev/rate-limiter'
import { GUEST_FEEDBACK, SESSION_GUEST_LIMIT } from '@looney/domain/karaoke'
import type { Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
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

    if ((await listGuests(ctx, session._id)).length >= SESSION_GUEST_LIMIT) {
        refuse('SESSION_FULL')
    }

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

const FEEDBACK_PER_GUEST: RateLimit = {
    name: 'feedbackPerGuest',
    config: { kind: 'token bucket', rate: 20, period: 5 * MINUTE },
}

export async function setGuestFeedback(
    ctx: MutationCtx,
    guestId: Id<'guest'>,
    feedback: string
) {
    await limitPerKey(ctx, FEEDBACK_PER_GUEST, guestId)
    await ctx.db.patch(guestId, {
        feedback: boundTextOrRefuse(feedback, GUEST_FEEDBACK),
    })
}

export async function listGuests(ctx: QueryCtx, sessionId: Id<'session'>) {
    return ctx.db
        .query('guest')
        .withIndex('by_sessionId', (q) => q.eq('sessionId', sessionId))
        .take(SESSION_GUEST_LIMIT)
}

export async function deleteGuests(ctx: MutationCtx, sessionId: Id<'session'>) {
    for (const { _id } of await listGuests(ctx, sessionId)) {
        await ctx.db.delete(_id)
    }
}
