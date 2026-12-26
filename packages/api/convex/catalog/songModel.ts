import {
    adoptGenre,
    normalizeLyrics,
    SONG_ARTIST,
    SONG_GENRE,
    SONG_LYRICS,
    SONG_TITLE,
} from '@looney/domain/catalog'
import type { Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { boundTextOrRefuse, refuse } from '../lib/refuse'
import { removeSongFromAllSetlists } from './setlistModel'

export type SongFields = {
    artist: string
    title: string
    genre: string
    lyrics: string
}

/** Without the archived ones, in no order. */
export async function listSongs(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    return ctx.db
        .query('song')
        .withIndex('by_organizationId_and_archivedAt', (q) =>
            q.eq('organizationId', organizationId).eq('archivedAt', undefined)
        )
        .collect()
}

/** Null for a song that is archived, foreign or does not exist. */
export async function getSong(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    songId: Id<'song'>
) {
    const song = await ctx.db.get(songId)

    return song?.organizationId === organizationId &&
        song.archivedAt === undefined
        ? song
        : null
}

/** Also an archived song, for the lips that point at it. */
async function getSongOfLip(ctx: QueryCtx, songId: Id<'song'>) {
    const song = await ctx.db.get(songId)

    if (!song) {
        throw new Error(
            `Song ${songId} is gone, though songs are only archived`
        )
    }

    return song
}

export async function getSongLabel(ctx: QueryCtx, songId: Id<'song'>) {
    const { _id, artist, title, isFavorite } = await getSongOfLip(ctx, songId)

    return { _id, artist, title, isFavorite }
}

/** Also of an archived song. */
export async function getSongFacts(ctx: QueryCtx, songId: Id<'song'>) {
    const { _id, artist, title, genre, archivedAt } = await getSongOfLip(
        ctx,
        songId
    )

    return { _id, artist, title, genre, isArchived: archivedAt !== undefined }
}

export async function getSongWithLyrics(ctx: QueryCtx, songId: Id<'song'>) {
    const { _id, artist, title, lyrics } = await getSongOfLip(ctx, songId)

    return { _id, artist, title, lyrics }
}

export async function requireSong(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    songId: Id<'song'>
) {
    return (await getSong(ctx, organizationId, songId)) ?? refuse('NOT_FOUND')
}

async function boundSongFields(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    { artist, title, genre, lyrics }: SongFields
): Promise<SongFields> {
    const songs = await listSongs(ctx, organizationId)

    return {
        artist: boundTextOrRefuse(artist, SONG_ARTIST),
        title: boundTextOrRefuse(title, SONG_TITLE),
        genre: adoptGenre(
            boundTextOrRefuse(genre, SONG_GENRE),
            songs.map((song) => song.genre)
        ),
        lyrics: boundTextOrRefuse(normalizeLyrics(lyrics), SONG_LYRICS),
    }
}

export async function createSong(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    fields: SongFields
) {
    return ctx.db.insert('song', {
        organizationId,
        ...(await boundSongFields(ctx, organizationId, fields)),
        isFavorite: false,
    })
}

export async function updateSong(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    songId: Id<'song'>,
    fields: SongFields
) {
    await requireSong(ctx, organizationId, songId)
    await ctx.db.patch(
        songId,
        await boundSongFields(ctx, organizationId, fields)
    )
}

export async function setSongFavorite(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    songId: Id<'song'>,
    isFavorite: boolean
) {
    await requireSong(ctx, organizationId, songId)
    await ctx.db.patch(songId, { isFavorite })
}

/** The song also leaves every setlist. The row stays, since lips point at it. */
export async function archiveSong(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    songId: Id<'song'>
) {
    await requireSong(ctx, organizationId, songId)
    await removeSongFromAllSetlists(ctx, songId)
    await ctx.db.patch(songId, { archivedAt: Date.now() })
}

/** Only for the songs of a test run, once nothing points at them. */
export async function deleteSongsOfTestRun(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    run: string
) {
    const songs = await ctx.db
        .query('song')
        .withIndex('by_organizationId_and_archivedAt', (q) =>
            q.eq('organizationId', organizationId)
        )
        .collect()

    for (const { _id, title } of songs) {
        if (title.includes(run)) {
            await removeSongFromAllSetlists(ctx, _id)
            await ctx.db.delete(_id)
        }
    }
}
