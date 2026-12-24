import {
    lyricsFromHyphenated,
    SETLIST_TITLE,
    SONG_ARTIST,
    SONG_GENRE,
    SONG_LYRICS,
    SONG_TITLE,
    UNKNOWN_GENRE,
} from '@looney/domain/catalog'
import type { Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'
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
        lyrics: boundTextOrRefuse(lyricsFromHyphenated(lyrics), SONG_LYRICS),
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
        const song = await getSongByLegacyId(ctx, organizationId, songLegacyId)

        if (!song) {
            throw new Error(`Song ${songLegacyId} has not been imported`)
        }

        if (song.archivedAt === undefined) {
            songIds.push(song._id)
        }
    }

    await replaceSetlistSongs(ctx, organizationId, setlistId, songIds)
}
