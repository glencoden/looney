import { v } from 'convex/values'
import type { Doc, Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import { getSongLabel } from '../catalog/songModel'
import { memberMutation, memberQuery } from '../lib/functions'
import {
    addDemoLip,
    callLipLive,
    getLiveLip,
    listLipsWithStatus,
    moveLip,
    restoreLip,
    withdrawLip,
} from './lipModel'
import { getSession, resetLyrics as resetLyricsOf } from './sessionModel'
import { queuedLipStatus } from './tables'

type SongLabel = Awaited<ReturnType<typeof getSongLabel>>

/** Reads a song once, however many lips ask for it. */
function songLabels(ctx: QueryCtx) {
    const labels = new Map<Id<'song'>, Promise<SongLabel>>()

    return (songId: Id<'song'>) => {
        const label = labels.get(songId) ?? getSongLabel(ctx, songId)

        labels.set(songId, label)

        return label
    }
}

async function lipOnBoard(
    labelOf: (songId: Id<'song'>) => Promise<SongLabel>,
    lip: Doc<'lip'>
) {
    return {
        _id: lip._id,
        song: await labelOf(lip.songId),
        singerName: lip.singerName,
        isDemo: lip.isDemo,
        createdAt: lip.createdAt,
        liveAt: lip.liveAt ?? null,
    }
}

/**
 * Everything the board shows. Takes the id as an address carries it. Null when
 * it names no session here.
 */
export const read = memberQuery({
    args: { sessionId: v.string() },
    handler: async (ctx, args) => {
        const sessionId = ctx.db.normalizeId('session', args.sessionId)
        const session =
            sessionId &&
            (await getSession(ctx, ctx.organization._id, sessionId))

        if (!session) {
            return null
        }

        const labelOf = songLabels(ctx)
        const live = await getLiveLip(ctx, session._id)
        const upNext = await listLipsWithStatus(ctx, session._id, 'up-next')
        const waiting = await listLipsWithStatus(ctx, session._id, 'waiting')

        return {
            session: {
                _id: session._id,
                title: session.title,
                joinCode: session.joinCode,
                startsAt: session.startsAt,
                endedAt: session.endedAt ?? null,
                hideFavorites: session.hideFavorites,
                lyricsResetAt: session.lyricsResetAt ?? null,
            },
            live: live && (await lipOnBoard(labelOf, live)),
            upNext: await Promise.all(
                upNext.map((lip) => lipOnBoard(labelOf, lip))
            ),
            waiting: await Promise.all(
                waiting.map((lip) => lipOnBoard(labelOf, lip))
            ),
        }
    },
})

/** Also sends the live lip back. `beforeLipId` null puts it last. */
export const moveToQueue = memberMutation({
    args: {
        lipId: v.id('lip'),
        to: queuedLipStatus,
        beforeLipId: v.union(v.id('lip'), v.null()),
    },
    handler: async (ctx, args) => {
        await moveLip(ctx, ctx.organization._id, args)
    },
})

/** `replacesLipId` is the live lip the caller sees, null for none. */
export const callLive = memberMutation({
    args: {
        lipId: v.id('lip'),
        replacesLipId: v.union(v.id('lip'), v.null()),
    },
    handler: async (ctx, args) => {
        await callLipLive(ctx, ctx.organization._id, args)
    },
})

export const withdraw = memberMutation({
    args: { lipId: v.id('lip') },
    handler: async (ctx, { lipId }) => {
        await withdrawLip(ctx, ctx.organization._id, lipId)
    },
})

export const undoWithdraw = memberMutation({
    args: { lipId: v.id('lip') },
    handler: async (ctx, { lipId }) => {
        await restoreLip(ctx, ctx.organization._id, lipId)
    },
})

export const addDemo = memberMutation({
    args: {
        sessionId: v.id('session'),
        songId: v.id('song'),
        singerName: v.string(),
    },
    handler: async (ctx, args) => addDemoLip(ctx, ctx.organization._id, args),
})

export const resetLyrics = memberMutation({
    args: { sessionId: v.id('session') },
    handler: async (ctx, { sessionId }) => {
        await resetLyricsOf(ctx, ctx.organization._id, sessionId)
    },
})
