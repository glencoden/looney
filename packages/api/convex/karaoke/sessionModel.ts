import {
    isSessionStart,
    SESSION_MAX_MS,
    SESSION_TITLE,
    sessionStateAt,
    type SessionState,
} from '@looney/domain/karaoke'
import type { PaginationOptions } from 'convex/server'
import { internal } from '../_generated/api'
import type { Doc, Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { requireSetlist } from '../catalog/setlistModel'
import { requireEvent } from '../event/eventModel'
import { boundTextOrRefuse, refuse } from '../lib/refuse'
import { mintPublicId } from '../lib/secret'
import { deleteSessionDigest } from '../analytics/sessionDigestModel'
import { detachDiagnosticsFromSession } from '../stage/diagnosticModel'
import { deleteGuests } from './guestModel'
import { deleteLips, finishLiveLip } from './lipModel'

export type NewSession = {
    title: string
    setlistId: Id<'setlist'>
    eventId?: Id<'event'>
    /** Now, where absent. */
    startsAt?: number
    hideFavorites: boolean
}

export async function getSession(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    sessionId: Id<'session'>
) {
    const session = await ctx.db.get(sessionId)

    return session?.organizationId === organizationId ? session : null
}

export async function requireSession(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    sessionId: Id<'session'>
) {
    return (
        (await getSession(ctx, organizationId, sessionId)) ??
        refuse('NOT_FOUND')
    )
}

export async function getSessionByJoinCode(ctx: QueryCtx, joinCode: string) {
    return ctx.db
        .query('session')
        .withIndex('by_joinCode', (q) => q.eq('joinCode', joinCode))
        .unique()
}

/** For a mutation. A query would not run again when the time has come. */
export function currentStateOf({
    startsAt,
    endedAt,
}: Doc<'session'>): SessionState {
    return sessionStateAt({ startsAt, endedAt: endedAt ?? null }, Date.now())
}

export function refuseIfEnded({ endedAt }: Doc<'session'>) {
    if (endedAt !== undefined) {
        refuse('SESSION_ENDED')
    }
}

const byStart = (a: Doc<'session'>, b: Doc<'session'>) =>
    a.startsAt - b.startsAt

/** Running and still to start, by their start. */
export async function listOpenSessions(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    const sessions = await ctx.db
        .query('session')
        .withIndex('by_organizationId_and_endedAt', (q) =>
            q.eq('organizationId', organizationId).eq('endedAt', undefined)
        )
        .collect()

    return sessions.sort(byStart)
}

/** The one that ended last comes first. */
export async function paginatePastSessions(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    paginationOpts: PaginationOptions
) {
    return ctx.db
        .query('session')
        .withIndex('by_organizationId_and_endedAt', (q) =>
            q.eq('organizationId', organizationId).gt('endedAt', undefined)
        )
        .order('desc')
        .paginate(paginationOpts)
}

async function sessionsOfEvent(ctx: QueryCtx, eventId: Id<'event'>) {
    return ctx.db
        .query('session')
        .withIndex('by_eventId', (q) => q.eq('eventId', eventId))
        .collect()
}

/** By their start. */
export async function listEventSessions(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    eventId: Id<'event'>
) {
    const sessions = await sessionsOfEvent(ctx, eventId)

    return sessions
        .filter((session) => session.organizationId === organizationId)
        .sort(byStart)
}

export async function createSession(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    { title, setlistId, eventId, startsAt, hideFavorites }: NewSession
) {
    const now = Date.now()
    const start = startsAt ?? now

    if (!isSessionStart(start, now)) {
        refuse('DATE_INVALID')
    }

    await requireSetlist(ctx, organizationId, setlistId)

    if (eventId) {
        await requireEvent(ctx, organizationId, eventId)
    }

    const sessionId = await ctx.db.insert('session', {
        organizationId,
        title: boundTextOrRefuse(title, SESSION_TITLE),
        setlistId,
        eventId,
        joinCode: mintPublicId(),
        startsAt: start,
        hideFavorites,
    })

    await ctx.scheduler.runAt(
        start + SESSION_MAX_MS,
        internal.karaoke.session.endForgotten,
        { sessionId }
    )

    return sessionId
}

/** Does nothing where the session has ended or is gone. */
export async function endOpenSession(
    ctx: MutationCtx,
    sessionId: Id<'session'>
) {
    const session = await ctx.db.get(sessionId)

    if (session && session.endedAt === undefined) {
        const now = Date.now()

        await finishLiveLip(ctx, sessionId, now)
        await ctx.db.patch(sessionId, { endedAt: now })
        // Apart from the end, which must not fail with it.
        await ctx.scheduler.runAfter(
            0,
            internal.analytics.sessionDigest.write,
            { sessionId }
        )
    }
}

/** One that has not started is deleted instead. */
export async function endSession(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    sessionId: Id<'session'>
) {
    const session = await requireSession(ctx, organizationId, sessionId)

    if (currentStateOf(session) === 'not-started') {
        refuse('SESSION_NOT_STARTED')
    }

    await endOpenSession(ctx, sessionId)
}

export async function deleteSession(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    sessionId: Id<'session'>
) {
    const session = await requireSession(ctx, organizationId, sessionId)

    if (currentStateOf(session) !== 'not-started') {
        refuse('SESSION_STARTED')
    }

    await deleteWithGuests(ctx, sessionId)
}

async function deleteWithGuests(ctx: MutationCtx, sessionId: Id<'session'>) {
    await deleteLips(ctx, sessionId)
    await deleteGuests(ctx, sessionId)
    await detachDiagnosticsFromSession(ctx, sessionId)
    await ctx.db.delete(sessionId)
}

/**
 * The sessions of an event about to be deleted live on without it. Returns
 * which they were.
 */
export async function detachSessionsFromEvent(
    ctx: MutationCtx,
    eventId: Id<'event'>
) {
    const sessions = await sessionsOfEvent(ctx, eventId)

    for (const { _id } of sessions) {
        await ctx.db.patch(_id, { eventId: undefined })
    }

    return sessions.map(({ _id }) => _id)
}

export async function resetLyrics(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    sessionId: Id<'session'>
) {
    refuseIfEnded(await requireSession(ctx, organizationId, sessionId))
    await ctx.db.patch(sessionId, { lyricsResetAt: Date.now() })
}

/** In whatever state they are. */
export async function deleteSessionsOfTestRun(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    run: string
) {
    const sessions = await ctx.db
        .query('session')
        .withIndex('by_organizationId_and_endedAt', (q) =>
            q.eq('organizationId', organizationId)
        )
        .collect()

    for (const { _id, title } of sessions) {
        if (title.includes(run)) {
            await deleteSessionDigest(ctx, _id)
            await deleteWithGuests(ctx, _id)
        }
    }
}
