import { compareSongs } from '@looney/domain/catalog'
import { v } from 'convex/values'
import { getSongWithLyrics, listSongs as songsOf } from '../catalog/songModel'
import { getLiveLip } from '../karaoke/lipModel'
import { getSession, listOpenSessions } from '../karaoke/sessionModel'
import { stageQuery } from '../lib/functions'

/** Whose key it is, and the sessions to show, by their start. */
export const readOrganization = stageQuery({
    args: {},
    handler: async (ctx) => {
        const sessions = await listOpenSessions(ctx, ctx.organization._id)

        return {
            name: ctx.organization.name,
            sessions: sessions.map(({ _id, title, startsAt }) => ({
                _id,
                title,
                startsAt,
            })),
        }
    },
})

/** What the stage screen shows of a session. Null when it names none here. */
export const readSession = stageQuery({
    args: { sessionId: v.string() },
    handler: async (ctx, args) => {
        const sessionId = ctx.db.normalizeId('session', args.sessionId)
        const session =
            sessionId &&
            (await getSession(ctx, ctx.organization._id, sessionId))

        if (!session) {
            return null
        }

        const live = await getLiveLip(ctx, session._id)

        return {
            _id: session._id,
            title: session.title,
            joinCode: session.joinCode,
            startsAt: session.startsAt,
            endedAt: session.endedAt ?? null,
            lyricsResetAt: session.lyricsResetAt ?? null,
            live: live && {
                _id: live._id,
                singerName: live.singerName,
                liveAt: live.liveAt ?? null,
                song: await getSongWithLyrics(ctx, live.songId),
            },
        }
    },
})

/**
 * Every song with its lyrics, by artist. The tool keeps them on disk, so that
 * the screen goes on without a connection.
 */
export const listSongs = stageQuery({
    args: {},
    handler: async (ctx) => {
        const songs = await songsOf(ctx, ctx.organization._id)

        return songs
            .sort(compareSongs)
            .map(({ _id, artist, title, lyrics }) => ({
                _id,
                artist,
                title,
                lyrics,
            }))
    },
})
