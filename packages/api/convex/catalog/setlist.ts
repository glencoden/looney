import { v } from 'convex/values'
import { adminMutation, memberQuery, publicQuery } from '../lib/functions'
import {
    archiveSetlist,
    createSetlist,
    getPublicSetlist,
    listSetlists,
    listSetlistSongIds,
    listWebsiteSongs,
    moveSongInSetlist,
    renameSetlist,
    setSetlistOnWebsite,
    setSetlistPublic,
    setSongInSetlist,
} from './setlistModel'

/** Newest first. The songs themselves are in `song:list`. */
export const list = memberQuery({
    args: {},
    handler: async (ctx) => {
        const setlists = await listSetlists(ctx, ctx.organization._id)

        return Promise.all(
            setlists
                .reverse()
                .map(async ({ _id, title, publicId, isPublic }) => ({
                    _id,
                    title,
                    publicId,
                    isPublic,
                    isOnWebsite: _id === ctx.organization.websiteSetlistId,
                    songIds: await listSetlistSongIds(ctx, _id),
                }))
        )
    },
})

export const readPublic = publicQuery({
    args: { publicId: v.string() },
    handler: async (ctx, { publicId }) => getPublicSetlist(ctx, publicId),
})

export const create = adminMutation({
    args: { title: v.string(), copyOf: v.optional(v.id('setlist')) },
    handler: async (ctx, args) =>
        createSetlist(ctx, ctx.organization._id, args),
})

export const rename = adminMutation({
    args: { setlistId: v.id('setlist'), title: v.string() },
    handler: async (ctx, { setlistId, title }) => {
        await renameSetlist(ctx, ctx.organization._id, setlistId, title)
    },
})

export const setPublic = adminMutation({
    args: { setlistId: v.id('setlist'), isPublic: v.boolean() },
    handler: async (ctx, { setlistId, isPublic }) => {
        await setSetlistPublic(ctx, ctx.organization._id, setlistId, isPublic)
    },
})

/** Empty where the organization has put no setlist on its website. */
export const readWebsite = publicQuery({
    args: { organizationSlug: v.string() },
    handler: async (ctx, { organizationSlug }) =>
        listWebsiteSongs(ctx, organizationSlug),
})

export const setOnWebsite = adminMutation({
    args: { setlistId: v.id('setlist'), isOnWebsite: v.boolean() },
    handler: async (ctx, { setlistId, isOnWebsite }) => {
        await setSetlistOnWebsite(
            ctx,
            ctx.organization._id,
            setlistId,
            isOnWebsite
        )
    },
})

export const archive = adminMutation({
    args: { setlistId: v.id('setlist') },
    handler: async (ctx, { setlistId }) => {
        await archiveSetlist(ctx, ctx.organization._id, setlistId)
    },
})

export const setSong = adminMutation({
    args: {
        setlistId: v.id('setlist'),
        songId: v.id('song'),
        isIncluded: v.boolean(),
    },
    handler: async (ctx, args) => {
        await setSongInSetlist(ctx, ctx.organization._id, args)
    },
})

export const moveSong = adminMutation({
    args: {
        setlistId: v.id('setlist'),
        songId: v.id('song'),
        beforeSongId: v.union(v.id('song'), v.null()),
    },
    handler: async (ctx, args) => {
        await moveSongInSetlist(ctx, ctx.organization._id, args)
    },
})
