import {
    lyricsFromLegacy,
    SETLIST_TITLE,
    SONG_ARTIST,
    SONG_GENRE,
    SONG_LYRICS,
    SONG_TITLE,
    UNKNOWN_GENRE,
} from '@looney/domain/catalog'
import { findStepMismatch } from '@looney/domain/stage'
import type { Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { mintPublicId } from '../lib/secret'
import { boundTextOrRefuse } from '../lib/refuse'
import { replaceSetlistSongs } from './setlistModel'

export type LegacySong = {
    legacyId: string
    artist: string
    title: string
    genre: string | null
    lyrics: string
    isFavorite: boolean
}

export type LegacyLyrics = Pick<LegacySong, 'legacyId' | 'lyrics'>

export type LegacySetlist = {
    legacyId: string
    title: string
    /** In the order they are to have. */
    songLegacyIds: string[]
}

/** Finds archived songs too: a lip may be of a song that has since gone. */
export async function getSongByLegacyId(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    legacyId: string
) {
    return ctx.db
        .query('song')
        .withIndex('by_organizationId_and_legacyId', (q) =>
            q.eq('organizationId', organizationId).eq('legacyId', legacyId)
        )
        .unique()
}

export async function getSetlistByLegacyId(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    legacyId: string
) {
    return ctx.db
        .query('setlist')
        .withIndex('by_organizationId_and_legacyId', (q) =>
            q.eq('organizationId', organizationId).eq('legacyId', legacyId)
        )
        .unique()
}

const storedLyrics = (lyrics: string) =>
    boundTextOrRefuse(lyricsFromLegacy(lyrics), SONG_LYRICS)

async function requireSongByLegacyId(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    legacyId: string
) {
    const song = await getSongByLegacyId(ctx, organizationId, legacyId)

    if (!song) {
        throw new Error(`Song ${legacyId} has not been imported`)
    }

    return song
}

/** Leaves everything but the lyrics as it is here. */
export async function importLyrics(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    { legacyId, lyrics }: LegacyLyrics
) {
    const song = await requireSongByLegacyId(ctx, organizationId, legacyId)

    await ctx.db.patch(song._id, { lyrics: storedLyrics(lyrics) })
}

/** Null where the stage screen steps through the song as the old tool did. */
export async function getStepMismatch(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    { legacyId, lyrics }: LegacyLyrics
) {
    const song = await requireSongByLegacyId(ctx, organizationId, legacyId)
    const mismatch = findStepMismatch(lyrics, song.lyrics)

    return mismatch && { artist: song.artist, title: song.title, ...mismatch }
}

/** The old product wins over changes made here since the last import. */
export async function importSong(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    { legacyId, artist, title, genre, lyrics, isFavorite }: LegacySong
) {
    const fields = {
        artist: boundTextOrRefuse(artist, SONG_ARTIST),
        title: boundTextOrRefuse(title, SONG_TITLE),
        genre: boundTextOrRefuse(genre?.trim() || UNKNOWN_GENRE, SONG_GENRE),
        lyrics: storedLyrics(lyrics),
        isFavorite,
    }
    const existing = await getSongByLegacyId(ctx, organizationId, legacyId)

    if (existing) {
        await ctx.db.patch(existing._id, fields)
    } else {
        await ctx.db.insert('song', { organizationId, legacyId, ...fields })
    }
}

export async function importSetlist(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    { legacyId, title, songLegacyIds }: LegacySetlist
) {
    const bounded = boundTextOrRefuse(title, SETLIST_TITLE)
    const existing = await getSetlistByLegacyId(ctx, organizationId, legacyId)
    const setlistId =
        existing?._id ??
        (await ctx.db.insert('setlist', {
            organizationId,
            legacyId,
            title: bounded,
            publicId: mintPublicId(),
            isPublic: false,
        }))

    await ctx.db.patch(setlistId, { title: bounded })

    const songIds: Id<'song'>[] = []

    for (const songLegacyId of songLegacyIds) {
        const song = await requireSongByLegacyId(
            ctx,
            organizationId,
            songLegacyId
        )

        if (song.archivedAt === undefined) {
            songIds.push(song._id)
        }
    }

    await replaceSetlistSongs(ctx, organizationId, setlistId, songIds)
}
