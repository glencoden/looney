import { SETLIST_TITLE } from '@looney/domain/catalog'
import { moveBefore } from '@looney/domain/ordering'
import type { Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { boundTextOrRefuse, refuse } from '../lib/refuse'
import { mintPublicId } from '../lib/secret'
import {
    getOrganizationBySlug,
    getOrganizationName,
    setWebsiteSetlist,
} from '../organization/organizationModel'
import { getSong, requireSong } from './songModel'

/** Without the archived ones, oldest first. */
export async function listSetlists(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    return ctx.db
        .query('setlist')
        .withIndex('by_organizationId_and_archivedAt', (q) =>
            q.eq('organizationId', organizationId).eq('archivedAt', undefined)
        )
        .collect()
}

export async function requireSetlist(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    setlistId: Id<'setlist'>
) {
    const setlist = await ctx.db.get(setlistId)

    return setlist?.organizationId === organizationId &&
        setlist.archivedAt === undefined
        ? setlist
        : refuse('NOT_FOUND')
}

/** Also of an archived one, for what still points at it. */
export async function getSetlistTitle(ctx: QueryCtx, setlistId: Id<'setlist'>) {
    return (await ctx.db.get(setlistId))?.title ?? null
}

async function listEntries(ctx: QueryCtx, setlistId: Id<'setlist'>) {
    return ctx.db
        .query('setlist_song')
        .withIndex('by_setlistId_and_position', (q) =>
            q.eq('setlistId', setlistId)
        )
        .collect()
}

/** In the setlist's order. */
export async function listSetlistSongIds(
    ctx: QueryCtx,
    setlistId: Id<'setlist'>
) {
    return (await listEntries(ctx, setlistId)).map(({ songId }) => songId)
}

export async function isSongInSetlist(
    ctx: QueryCtx,
    setlistId: Id<'setlist'>,
    songId: Id<'song'>
) {
    const entries = await ctx.db
        .query('setlist_song')
        .withIndex('by_songId', (q) => q.eq('songId', songId))
        .collect()

    return entries.some((entry) => entry.setlistId === setlistId)
}

/** The setlist's songs in its order, whether or not it is archived. */
export async function listSetlistSongs(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    setlistId: Id<'setlist'>
) {
    const songIds = await listSetlistSongIds(ctx, setlistId)
    const songs = await Promise.all(
        songIds.map((songId) => getSong(ctx, organizationId, songId))
    )

    return songs.flatMap((song) =>
        song
            ? {
                  _id: song._id,
                  artist: song.artist,
                  title: song.title,
                  genre: song.genre,
                  isFavorite: song.isFavorite,
              }
            : []
    )
}

/** What anyone holding the link may see. Null unless the setlist is public. */
export async function getPublicSetlist(ctx: QueryCtx, publicId: string) {
    const setlist = await ctx.db
        .query('setlist')
        .withIndex('by_publicId', (q) => q.eq('publicId', publicId))
        .unique()

    if (!setlist?.isPublic || setlist.archivedAt !== undefined) {
        return null
    }

    const { _id, organizationId, title } = setlist
    const band = await getOrganizationName(ctx, organizationId)

    if (band === null) {
        return null
    }

    const songs = await listSetlistSongs(ctx, organizationId, _id)

    return {
        title,
        band,
        songs: songs.map(({ artist, title, genre, isFavorite }) => ({
            artist,
            title,
            genre,
            isFavorite,
        })),
    }
}

async function insertEntries(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    setlistId: Id<'setlist'>,
    songIds: Id<'song'>[]
) {
    for (const [position, songId] of songIds.entries()) {
        await ctx.db.insert('setlist_song', {
            organizationId,
            setlistId,
            songId,
            position,
        })
    }
}

export async function createSetlist(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    { title, copyOf }: { title: string; copyOf?: Id<'setlist'> }
) {
    const bounded = boundTextOrRefuse(title, SETLIST_TITLE)
    const source = copyOf && (await requireSetlist(ctx, organizationId, copyOf))
    const setlistId = await ctx.db.insert('setlist', {
        organizationId,
        title: bounded,
        publicId: mintPublicId(),
        isPublic: false,
    })

    if (source) {
        await insertEntries(
            ctx,
            organizationId,
            setlistId,
            await listSetlistSongIds(ctx, source._id)
        )
    }

    return setlistId
}

export async function renameSetlist(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    setlistId: Id<'setlist'>,
    title: string
) {
    await requireSetlist(ctx, organizationId, setlistId)
    await ctx.db.patch(setlistId, {
        title: boundTextOrRefuse(title, SETLIST_TITLE),
    })
}

export async function setSetlistPublic(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    setlistId: Id<'setlist'>,
    isPublic: boolean
) {
    await requireSetlist(ctx, organizationId, setlistId)
    await ctx.db.patch(setlistId, { isPublic })
}

export async function archiveSetlist(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    setlistId: Id<'setlist'>
) {
    await requireSetlist(ctx, organizationId, setlistId)
    await ctx.db.patch(setlistId, { archivedAt: Date.now() })
    await setSetlistOnWebsite(ctx, organizationId, setlistId, false)
}

/** The website lists one setlist: putting one on takes the other off. */
export async function setSetlistOnWebsite(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    setlistId: Id<'setlist'>,
    isOnWebsite: boolean
) {
    const organization = await ctx.db.get(organizationId)

    if (isOnWebsite) {
        await requireSetlist(ctx, organizationId, setlistId)
        await setWebsiteSetlist(ctx, organizationId, setlistId)
    } else if (organization?.websiteSetlistId === setlistId) {
        await setWebsiteSetlist(ctx, organizationId, undefined)
    }
}

/** The songs the organization shows on its website, in the setlist's order. */
export async function listWebsiteSongs(
    ctx: QueryCtx,
    organizationSlug: string
) {
    const organization = await getOrganizationBySlug(ctx, organizationSlug)

    if (!organization?.websiteSetlistId) {
        return []
    }

    const songs = await listSetlistSongs(
        ctx,
        organization._id,
        organization.websiteSetlistId
    )

    return songs.map(({ artist, title, genre }) => ({ artist, title, genre }))
}

/** Adds at the end. Adding a song that is there, or removing one that is not, does nothing. */
export async function setSongInSetlist(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    {
        setlistId,
        songId,
        isIncluded,
    }: { setlistId: Id<'setlist'>; songId: Id<'song'>; isIncluded: boolean }
) {
    await requireSetlist(ctx, organizationId, setlistId)

    const entries = await listEntries(ctx, setlistId)
    const entry = entries.find((candidate) => candidate.songId === songId)

    if (!isIncluded) {
        if (entry) {
            await ctx.db.delete(entry._id)
        }

        return
    }

    await requireSong(ctx, organizationId, songId)

    if (!entry) {
        await ctx.db.insert('setlist_song', {
            organizationId,
            setlistId,
            songId,
            position: (entries.at(-1)?.position ?? -1) + 1,
        })
    }
}

/** Puts a song in front of another one, or at the end for `null`. */
export async function moveSongInSetlist(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    {
        setlistId,
        songId,
        beforeSongId,
    }: {
        setlistId: Id<'setlist'>
        songId: Id<'song'>
        beforeSongId: Id<'song'> | null
    }
) {
    await requireSetlist(ctx, organizationId, setlistId)

    const entries = await listEntries(ctx, setlistId)
    const order = moveBefore(
        entries.map((entry) => entry.songId),
        songId,
        beforeSongId
    )

    for (const entry of entries) {
        const position = order.indexOf(entry.songId)

        if (entry.position !== position) {
            await ctx.db.patch(entry._id, { position })
        }
    }
}

export async function removeSongFromAllSetlists(
    ctx: MutationCtx,
    songId: Id<'song'>
) {
    const entries = await ctx.db
        .query('setlist_song')
        .withIndex('by_songId', (q) => q.eq('songId', songId))
        .collect()

    for (const entry of entries) {
        await ctx.db.delete(entry._id)
    }
}

/** Gives a setlist exactly these songs in this order. */
export async function replaceSetlistSongs(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    setlistId: Id<'setlist'>,
    songIds: Id<'song'>[]
) {
    for (const entry of await listEntries(ctx, setlistId)) {
        await ctx.db.delete(entry._id)
    }

    await insertEntries(ctx, organizationId, setlistId, songIds)
}

export async function deleteSetlistsOfTestRun(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    run: string
) {
    const setlists = await ctx.db
        .query('setlist')
        .withIndex('by_organizationId_and_archivedAt', (q) =>
            q.eq('organizationId', organizationId)
        )
        .collect()

    for (const { _id, title } of setlists) {
        if (title.includes(run)) {
            for (const entry of await listEntries(ctx, _id)) {
                await ctx.db.delete(entry._id)
            }

            await ctx.db.delete(_id)
        }
    }
}
