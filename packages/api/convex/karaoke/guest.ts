import { v } from 'convex/values'
import { listSetlistSongs } from '../catalog/setlistModel'
import { getSongLabel } from '../catalog/songModel'
import {
    guestMutation,
    guestQuery,
    publicMutation,
    publicQuery,
} from '../lib/functions'
import {
    getOrganizationByLegacyJoinSecret,
    getOrganizationName,
} from '../organization/organizationModel'
import { joinSession, setGuestFeedback } from './guestModel'
import {
    addGuestLip,
    listGuestLips,
    readQueue as readQueueOf,
    withdrawGuestLip,
} from './lipModel'
import { getSessionByJoinCode, listOpenSessions } from './sessionModel'

// The two reads by join code take no guest token, so that Convex answers all
// guests of a session from one cached result.

/** What a guest sees of the session itself. Null for an unknown join code. */
export const readSession = publicQuery({
    args: { joinCode: v.string() },
    handler: async (ctx, { joinCode }) => {
        const session = await getSessionByJoinCode(ctx, joinCode)

        if (!session) {
            return null
        }

        const { organizationId, setlistId, hideFavorites } = session
        const songs = setlistId
            ? await listSetlistSongs(ctx, organizationId, setlistId)
            : []

        return {
            title: session.title,
            band: await getOrganizationName(ctx, organizationId),
            startsAt: session.startsAt,
            endedAt: session.endedAt ?? null,
            songs: songs.map((song) => ({
                ...song,
                isFavorite: song.isFavorite && !hideFavorites,
            })),
        }
    },
})

/**
 * `lipIds` are the lips still to be called, the next one first. `songs` holds
 * only those with a turn. Null for an unknown join code.
 */
export const readQueue = publicQuery({
    args: { joinCode: v.string() },
    handler: async (ctx, { joinCode }) => {
        const session = await getSessionByJoinCode(ctx, joinCode)

        return session && readQueueOf(ctx, session._id)
    },
})

/**
 * Where a join link of the old product leads: the open sessions by their
 * start. Null for an unknown secret.
 */
export const listByLegacySecret = publicQuery({
    args: { secret: v.string() },
    handler: async (ctx, { secret }) => {
        const organization = await getOrganizationByLegacyJoinSecret(
            ctx,
            secret
        )

        if (!organization) {
            return null
        }

        const sessions = await listOpenSessions(ctx, organization._id)

        return sessions.map(({ joinCode, title, startsAt }) => ({
            joinCode,
            title,
            startsAt,
        }))
    },
})

/** `guestToken` is what an earlier join of this session gave, if any. */
export const join = publicMutation({
    args: { joinCode: v.string(), guestToken: v.optional(v.string()) },
    handler: async (ctx, args) => ({
        guestToken: await joinSession(ctx, args),
    }),
})

/** The guest's own lips, oldest first, whatever became of them. */
export const me = guestQuery({
    args: {},
    handler: async (ctx) => {
        const lips = await listGuestLips(ctx, ctx.guest._id)

        return {
            feedback: ctx.guest.feedback,
            lips: await Promise.all(
                lips.map(async ({ _id, songId, singerName, status }) => ({
                    _id,
                    song: await getSongLabel(ctx, songId),
                    singerName,
                    status,
                }))
            ),
        }
    },
})

export const addLip = guestMutation({
    args: { songId: v.id('song'), singerName: v.string() },
    handler: async (ctx, args) =>
        addGuestLip(ctx, { guest: ctx.guest, session: ctx.session }, args),
})

export const withdrawLip = guestMutation({
    args: { lipId: v.id('lip') },
    handler: async (ctx, { lipId }) => {
        await withdrawGuestLip(
            ctx,
            { guest: ctx.guest, session: ctx.session },
            lipId
        )
    },
})

/** Also after the session has ended. */
export const setFeedback = guestMutation({
    args: { feedback: v.string() },
    handler: async (ctx, { feedback }) => {
        await setGuestFeedback(ctx, ctx.guest._id, feedback)
    },
})
