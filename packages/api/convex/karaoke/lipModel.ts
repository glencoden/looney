import {
    canLipBecome,
    countSongTurns,
    endPosition,
    isQueued,
    LIP_STATUSES,
    placeInQueue,
    retiredLipStatus,
    SESSION_LIP_LIMIT,
    signUpRefusal,
    SINGER_NAME,
    type LipStatus,
    type QueuedLipStatus,
} from '@looney/domain/karaoke'
import { MINUTE } from '@convex-dev/rate-limiter'
import type { Doc, Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { isSongInSetlist } from '../catalog/setlistModel'
import { requireSong } from '../catalog/songModel'
import { limitPerKey, type RateLimit } from '../lib/rateLimit'
import { boundTextOrRefuse, refuse } from '../lib/refuse'
import { currentStateOf, refuseIfEnded, requireSession } from './sessionModel'

/** Reached only by signing up and withdrawing over and over. */
const LIPS_PER_GUEST: RateLimit = {
    name: 'lipPerGuest',
    config: { kind: 'token bucket', rate: 10, period: 5 * MINUTE },
}

const STATUS_TIME = {
    'up-next': 'upNextAt',
    live: 'liveAt',
    sung: 'sungAt',
    'no-show': 'noShowAt',
    withdrawn: 'withdrawnAt',
} as const satisfies Partial<Record<LipStatus, keyof Doc<'lip'>>>

/** What a lip's row takes on with a status. */
function entering(status: LipStatus, now: number) {
    return {
        status,
        ...(status !== 'waiting' && { [STATUS_TIME[status]]: now }),
    }
}

/** In the queue's order. */
export async function listLipsWithStatus(
    ctx: QueryCtx,
    sessionId: Id<'session'>,
    status: LipStatus
) {
    return ctx.db
        .query('lip')
        .withIndex('by_sessionId_and_status_and_position', (q) =>
            q.eq('sessionId', sessionId).eq('status', status)
        )
        .collect()
}

/** All of a session, grouped by status. */
export async function listSessionLips(ctx: QueryCtx, sessionId: Id<'session'>) {
    return ctx.db
        .query('lip')
        .withIndex('by_sessionId_and_status_and_position', (q) =>
            q.eq('sessionId', sessionId)
        )
        .collect()
}

/** Up to the limit guests can fill a session to, whatever became of the lips. */
async function countSessionLips(ctx: QueryCtx, sessionId: Id<'session'>) {
    const lips = await ctx.db
        .query('lip')
        .withIndex('by_sessionId_and_status_and_position', (q) =>
            q.eq('sessionId', sessionId)
        )
        .take(SESSION_LIP_LIMIT)

    return lips.length
}

export async function countLipsByStatus(
    ctx: QueryCtx,
    sessionId: Id<'session'>
) {
    const counts = Object.fromEntries(
        LIP_STATUSES.map((status) => [status, 0])
    ) as Record<LipStatus, number>

    for (const { status } of await listSessionLips(ctx, sessionId)) {
        counts[status] += 1
    }

    return counts
}

/** At most one lip of a session is live. */
export async function getLiveLip(ctx: QueryCtx, sessionId: Id<'session'>) {
    return ctx.db
        .query('lip')
        .withIndex('by_sessionId_and_status_and_position', (q) =>
            q.eq('sessionId', sessionId).eq('status', 'live')
        )
        .unique()
}

/** The queue in the order of calling, and the songs that had or await a turn. */
export async function readQueue(ctx: QueryCtx, sessionId: Id<'session'>) {
    const lips = await listSessionLips(ctx, sessionId)
    const idsWith = (status: LipStatus) =>
        lips.filter((lip) => lip.status === status).map(({ _id }) => _id)

    return {
        lipIds: [...idsWith('up-next'), ...idsWith('waiting')],
        songs: [...countSongTurns(lips)].map(([songId, turns]) => ({
            songId,
            ...turns,
        })),
    }
}

export async function listGuestLips(ctx: QueryCtx, guestId: Id<'guest'>) {
    return ctx.db
        .query('lip')
        .withIndex('by_guestId', (q) => q.eq('guestId', guestId))
        .collect()
}

async function addLip(
    ctx: MutationCtx,
    { _id: sessionId, organizationId }: Doc<'session'>,
    lip: {
        songId: Id<'song'>
        guestId?: Id<'guest'>
        singerName: string
        isDemo: boolean
    }
) {
    const lastWith = (status: LipStatus) =>
        ctx.db
            .query('lip')
            .withIndex('by_sessionId_and_status_and_position', (q) =>
                q.eq('sessionId', sessionId).eq('status', status)
            )
            .order('desc')
            .first()
    // Behind the withdrawn ones too, which keep their place for an undo.
    const [waiting, withdrawn] = await Promise.all([
        lastWith('waiting'),
        lastWith('withdrawn'),
    ])
    const last = Math.max(waiting?.position ?? 0, withdrawn?.position ?? 0)

    return ctx.db.insert('lip', {
        organizationId,
        sessionId,
        ...lip,
        singerName: boundTextOrRefuse(lip.singerName, SINGER_NAME),
        status: 'waiting',
        position: endPosition(last),
        createdAt: Date.now(),
    })
}

export async function addGuestLip(
    ctx: MutationCtx,
    { guest, session }: { guest: Doc<'guest'>; session: Doc<'session'> },
    { songId, singerName }: { songId: Id<'song'>; singerName: string }
) {
    const state = currentStateOf(session)

    if (state !== 'running') {
        refuse(state === 'ended' ? 'SESSION_ENDED' : 'SESSION_NOT_STARTED')
    }

    await requireSong(ctx, session.organizationId, songId)

    if (
        !session.setlistId ||
        !(await isSongInSetlist(ctx, session.setlistId, songId))
    ) {
        refuse('NOT_FOUND')
    }

    const refusal = signUpRefusal(await listGuestLips(ctx, guest._id), songId)

    if (refusal) {
        refuse(refusal)
    }

    if ((await countSessionLips(ctx, session._id)) >= SESSION_LIP_LIMIT) {
        refuse('SESSION_FULL')
    }

    await limitPerKey(ctx, LIPS_PER_GUEST, guest._id)

    return addLip(ctx, session, {
        songId,
        guestId: guest._id,
        singerName,
        isDemo: false,
    })
}

/** A guest takes back only what the band has not picked yet. */
export async function withdrawGuestLip(
    ctx: MutationCtx,
    { guest, session }: { guest: Doc<'guest'>; session: Doc<'session'> },
    lipId: Id<'lip'>
) {
    const lip = await ctx.db.get(lipId)

    if (lip?.guestId !== guest._id) {
        refuse('NOT_FOUND')
    }

    refuseIfEnded(session)

    if (lip.status !== 'waiting') {
        refuse('QUEUE_CHANGED')
    }

    await ctx.db.patch(lipId, entering('withdrawn', Date.now()))
}

/** Any song of the organization, also one that is not in the setlist. */
export async function addDemoLip(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    {
        sessionId,
        songId,
        singerName,
    }: { sessionId: Id<'session'>; songId: Id<'song'>; singerName: string }
) {
    const session = await requireSession(ctx, organizationId, sessionId)

    refuseIfEnded(session)
    await requireSong(ctx, organizationId, songId)

    return addLip(ctx, session, { songId, singerName, isDemo: true })
}

/** For a member's command: the lip of a session that has not ended. */
async function requireLip(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    lipId: Id<'lip'>
) {
    const lip = await ctx.db.get(lipId)

    if (lip?.organizationId !== organizationId) {
        refuse('NOT_FOUND')
    }

    refuseIfEnded(await requireSession(ctx, organizationId, lip.sessionId))

    return lip
}

/** Puts a waiting, up next or live lip in front of another, or last for `null`. */
export async function moveLip(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    {
        lipId,
        to,
        beforeLipId,
    }: { lipId: Id<'lip'>; to: QueuedLipStatus; beforeLipId: Id<'lip'> | null }
) {
    const lip = await requireLip(ctx, organizationId, lipId)

    if (lip.status !== to) {
        if (!canLipBecome(lip.status, to)) {
            refuse('QUEUE_CHANGED')
        }

        await ctx.db.patch(lipId, entering(to, Date.now()))
    }

    const queue = await listLipsWithStatus(ctx, lip.sessionId, to)
    const placed = placeInQueue(
        queue
            .filter(({ _id }) => lip.status === to || _id !== lipId)
            .map(({ _id, position }) => ({ key: _id, position })),
        lipId,
        beforeLipId
    )

    for (const { key, position } of placed) {
        await ctx.db.patch(key, { position })
    }
}

/**
 * `replacesLipId` is the live lip the caller saw. With another one live by now,
 * someone else has just called it, and it must not be retired by mistake.
 * Calling the lip that is live already does nothing.
 */
export async function callLipLive(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    {
        lipId,
        replacesLipId,
    }: { lipId: Id<'lip'>; replacesLipId: Id<'lip'> | null }
) {
    const lip = await requireLip(ctx, organizationId, lipId)

    if (lip.status === 'live') {
        return
    }

    const live = await getLiveLip(ctx, lip.sessionId)

    if (
        !canLipBecome(lip.status, 'live') ||
        (live?._id ?? null) !== replacesLipId
    ) {
        refuse('QUEUE_CHANGED')
    }

    const now = Date.now()

    if (live) {
        await ctx.db.patch(
            live._id,
            entering(retiredLipStatus(live.liveAt ?? now, now), now)
        )
    }

    await ctx.db.patch(lipId, entering('live', now))
}

/** For a session that ends. Its last singer has sung, however briefly. */
export async function finishLiveLip(
    ctx: MutationCtx,
    sessionId: Id<'session'>,
    now: number
) {
    const live = await getLiveLip(ctx, sessionId)

    if (live) {
        await ctx.db.patch(live._id, entering('sung', now))
    }
}

export async function withdrawLip(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    lipId: Id<'lip'>
) {
    const { status } = await requireLip(ctx, organizationId, lipId)

    if (!isQueued(status)) {
        refuse('QUEUE_CHANGED')
    }

    await ctx.db.patch(lipId, {
        ...entering('withdrawn', Date.now()),
        withdrawnFrom: status,
    })
}

/**
 * Undoes a member's withdrawal: the lip is back where it was, since a withdrawn
 * lip keeps its position. A guest who has signed up again meanwhile may then
 * have more lips than the limit, but never two for one song.
 */
export async function restoreLip(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    lipId: Id<'lip'>
) {
    const lip = await requireLip(ctx, organizationId, lipId)

    if (lip.status !== 'withdrawn' || !lip.withdrawnFrom) {
        refuse('QUEUE_CHANGED')
    }

    if (
        lip.guestId &&
        signUpRefusal(await listGuestLips(ctx, lip.guestId), lip.songId) ===
            'SONG_ALREADY_CHOSEN'
    ) {
        refuse('SONG_ALREADY_CHOSEN')
    }

    await ctx.db.patch(lipId, {
        status: lip.withdrawnFrom,
        withdrawnAt: undefined,
        withdrawnFrom: undefined,
    })
}

export async function deleteLips(ctx: MutationCtx, sessionId: Id<'session'>) {
    for (const { _id } of await listSessionLips(ctx, sessionId)) {
        await ctx.db.delete(_id)
    }
}
