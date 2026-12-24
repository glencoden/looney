import { expect, test } from 'vitest'
import { api, internal } from '../_generated/api'
import { createTest, seedOrganization } from '../lib/test.setup'

const { importSongs, importSetlists, count } = internal.catalog.legacyImport

const song = (legacyId: string, title: string) => ({
    legacyId,
    artist: 'Band ',
    title,
    genre: null,
    lyrics: 'Sing-ing\r\n1 - 2',
    isFavorite: true,
})

test('imports songs and setlists, and updates them the second time', async () => {
    const t = createTest()
    const { organizationId, member } = await seedOrganization(t)
    const organizationSlug = 'band'
    const setlist = { legacyId: 'l', title: 'Summer' }

    await t.mutation(importSongs, {
        organizationSlug,
        rows: [song('a', 'A'), song('b', 'B')],
    })
    await t.mutation(importSetlists, {
        organizationSlug,
        rows: [{ ...setlist, songLegacyIds: ['b', 'a'] }],
    })
    const [before] = await member.as.query(api.catalog.setlist.list, {
        organizationId,
    })

    await t.mutation(importSongs, {
        organizationSlug,
        rows: [{ ...song('a', 'A2'), genre: 'Pop' }],
    })
    await t.mutation(importSetlists, {
        organizationSlug,
        rows: [{ ...setlist, songLegacyIds: ['a', 'b'] }],
    })
    const [after] = await member.as.query(api.catalog.setlist.list, {
        organizationId,
    })

    expect(after).toEqual({
        ...before,
        songIds: [...before!.songIds].reverse(),
    })
    expect(
        await member.as.query(api.catalog.song.get, {
            organizationId,
            songId: after!.songIds[0]!,
        })
    ).toMatchObject({
        artist: 'Band',
        title: 'A2',
        genre: 'Pop',
        lyrics: 'Sing\u2027ing\n1 - 2',
        isFavorite: true,
    })
    expect(
        await member.as.query(api.catalog.song.get, {
            organizationId,
            songId: after!.songIds[1]!,
        })
    ).toMatchObject({ genre: 'Unknown' })
    expect(await t.query(count, { organizationSlug })).toEqual({
        songs: 2,
        setlists: 1,
        setlistSongs: 2,
    })
})

test('stops at a setlist whose song was not imported', async () => {
    const t = createTest()
    await seedOrganization(t)

    await expect(
        t.mutation(importSetlists, {
            organizationSlug: 'band',
            rows: [{ legacyId: 'l', title: 'X', songLegacyIds: ['gone'] }],
        })
    ).rejects.toThrow('has not been imported')
})
