import { v } from 'convex/values'
import { adminMutation, memberQuery } from '../lib/functions'
import {
    archiveSong,
    createSong,
    getSong,
    listSongs,
    setSongFavorite,
    updateSong,
} from './songModel'

const songFields = {
    artist: v.string(),
    title: v.string(),
    genre: v.string(),
    lyrics: v.string(),
}

export const list = memberQuery({
    args: {},
    handler: async (ctx) => {
        const songs = await listSongs(ctx, ctx.organization._id)

        return songs.map(({ _id, artist, title, genre, isFavorite }) => ({
            _id,
            artist,
            title,
            genre,
            isFavorite,
        }))
    },
})

/** Takes the id as an address carries it. Null when it names no song here. */
export const get = memberQuery({
    args: { songId: v.string() },
    handler: async (ctx, args) => {
        const songId = ctx.db.normalizeId('song', args.songId)
        const song =
            songId && (await getSong(ctx, ctx.organization._id, songId))

        return (
            song && {
                _id: song._id,
                artist: song.artist,
                title: song.title,
                genre: song.genre,
                lyrics: song.lyrics,
                isFavorite: song.isFavorite,
            }
        )
    },
})

export const create = adminMutation({
    args: songFields,
    handler: async (ctx, fields) =>
        createSong(ctx, ctx.organization._id, fields),
})

export const update = adminMutation({
    args: { songId: v.id('song'), ...songFields },
    handler: async (ctx, { songId, ...fields }) => {
        await updateSong(ctx, ctx.organization._id, songId, fields)
    },
})

export const setFavorite = adminMutation({
    args: { songId: v.id('song'), isFavorite: v.boolean() },
    handler: async (ctx, { songId, isFavorite }) => {
        await setSongFavorite(ctx, ctx.organization._id, songId, isFavorite)
    },
})

export const archive = adminMutation({
    args: { songId: v.id('song') },
    handler: async (ctx, { songId }) => {
        await archiveSong(ctx, ctx.organization._id, songId)
    },
})
