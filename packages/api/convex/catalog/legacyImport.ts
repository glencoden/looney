import { v } from 'convex/values'
import { internalMutation, internalQuery } from '../_generated/server'
import { requireOrganizationBySlug } from '../organization/organizationModel'
import {
    getStepMismatch,
    importLyrics,
    importSetlist,
    importSong,
} from './legacyImportModel'

// Called by scripts/migrate-from-postgres.mjs. Importing the same rows again
// updates them.

export const importSongs = internalMutation({
    args: {
        organizationSlug: v.string(),
        rows: v.array(
            v.object({
                legacyId: v.string(),
                artist: v.string(),
                title: v.string(),
                genre: v.union(v.string(), v.null()),
                lyrics: v.string(),
                isFavorite: v.boolean(),
            })
        ),
    },
    handler: async (ctx, { organizationSlug, rows }) => {
        const { _id } = await requireOrganizationBySlug(ctx, organizationSlug)

        for (const row of rows) {
            await importSong(ctx, _id, row)
        }
    },
})

const lyricsRows = {
    organizationSlug: v.string(),
    rows: v.array(v.object({ legacyId: v.string(), lyrics: v.string() })),
}

export const importSongLyrics = internalMutation({
    args: lyricsRows,
    handler: async (ctx, { organizationSlug, rows }) => {
        const { _id } = await requireOrganizationBySlug(ctx, organizationSlug)

        for (const row of rows) {
            await importLyrics(ctx, _id, row)
        }
    },
})

/** Takes the old lyrics. Returns the songs that step differently here. */
export const listStepMismatches = internalQuery({
    args: lyricsRows,
    handler: async (ctx, { organizationSlug, rows }) => {
        const { _id } = await requireOrganizationBySlug(ctx, organizationSlug)
        const mismatches = await Promise.all(
            rows.map((row) => getStepMismatch(ctx, _id, row))
        )

        return mismatches.filter((mismatch) => mismatch !== null)
    },
})

export const importSetlists = internalMutation({
    args: {
        organizationSlug: v.string(),
        rows: v.array(
            v.object({
                legacyId: v.string(),
                title: v.string(),
                songLegacyIds: v.array(v.string()),
            })
        ),
    },
    handler: async (ctx, { organizationSlug, rows }) => {
        const { _id } = await requireOrganizationBySlug(ctx, organizationSlug)

        for (const row of rows) {
            await importSetlist(ctx, _id, row)
        }
    },
})

/** What of the import is there now, archived rows included. */
export const count = internalQuery({
    args: { organizationSlug: v.string() },
    handler: async (ctx, { organizationSlug }) => {
        const { _id } = await requireOrganizationBySlug(ctx, organizationSlug)
        const songs = await ctx.db
            .query('song')
            .withIndex('by_organizationId_and_legacyId', (q) =>
                q.eq('organizationId', _id).gt('legacyId', undefined)
            )
            .collect()
        const setlists = await ctx.db
            .query('setlist')
            .withIndex('by_organizationId_and_legacyId', (q) =>
                q.eq('organizationId', _id).gt('legacyId', undefined)
            )
            .collect()
        let setlistSongs = 0

        for (const { _id: setlistId } of setlists) {
            const entries = await ctx.db
                .query('setlist_song')
                .withIndex('by_setlistId_and_position', (q) =>
                    q.eq('setlistId', setlistId)
                )
                .collect()

            setlistSongs += entries.length
        }

        return {
            songs: songs.length,
            setlists: setlists.length,
            setlistSongs,
        }
    },
})
