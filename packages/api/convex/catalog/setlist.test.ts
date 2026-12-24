import { SETLIST_TITLE } from '@looney/domain/catalog'
import { expect, test } from 'vitest'
import { api } from '../_generated/api'
import type { Id } from '../_generated/dataModel'
import {
    createTest,
    expectRefusal,
    seedOrganization,
    type Test,
} from '../lib/test.setup'

const {
    list,
    create,
    rename,
    setPublic,
    archive,
    setSong,
    moveSong,
    readPublic,
    readWebsite,
    setOnWebsite,
} = api.catalog.setlist

/** A setlist holding the songs A, B and C. */
async function seedSetlist(t: Test = createTest(), slug?: string) {
    const band = await seedOrganization(t, slug)
    const { organizationId, admin, member } = band
    const setlistId = await admin.as.mutation(create, {
        organizationId,
        title: 'Summer',
    })
    const songs = {} as Record<'A' | 'B' | 'C', Id<'song'>>

    for (const title of ['A', 'B', 'C'] as const) {
        songs[title] = await admin.as.mutation(api.catalog.song.create, {
            organizationId,
            artist: 'Band',
            title,
            genre: 'Rock',
            lyrics: '',
        })
        await admin.as.mutation(setSong, {
            organizationId,
            setlistId,
            songId: songs[title],
            isIncluded: true,
        })
    }

    const read = () => member.as.query(list, { organizationId })

    return {
        ...band,
        setlistId,
        songs,
        read,
        order: async (id = setlistId) =>
            (await read())
                .find(({ _id }) => _id === id)!
                .songIds.map(
                    (songId) =>
                        Object.entries(songs).find(
                            ([, own]) => own === songId
                        )?.[0]
                )
                .join(''),
    }
}

test('adds at the end, once, and removes', async () => {
    const { organizationId, admin, setlistId, songs, order } =
        await seedSetlist()
    const set = (songId: Id<'song'>, isIncluded: boolean) =>
        admin.as.mutation(setSong, {
            organizationId,
            setlistId,
            songId,
            isIncluded,
        })

    await set(songs.A, true)
    expect(await order()).toBe('ABC')
    await set(songs.A, false)
    await set(songs.A, false)
    expect(await order()).toBe('BC')
    await set(songs.A, true)
    expect(await order()).toBe('BCA')
})

test('moves a song in front of another, or to the end', async () => {
    const { organizationId, admin, setlistId, songs, order } =
        await seedSetlist()

    async function move(song: 'A' | 'B' | 'C', before: 'A' | 'B' | 'C' | null) {
        await admin.as.mutation(moveSong, {
            organizationId,
            setlistId,
            songId: songs[song],
            beforeSongId: before && songs[before],
        })

        return order()
    }

    expect(await move('C', 'A')).toBe('CAB')
    expect(await move('C', null)).toBe('ABC')
    expect(await move('A', 'C')).toBe('BAC')
})

test('a copy has the same songs in the same order, and its own page', async () => {
    const { organizationId, admin, setlistId, songs, order, read } =
        await seedSetlist()

    await admin.as.mutation(moveSong, {
        organizationId,
        setlistId,
        songId: songs.C,
        beforeSongId: songs.A,
    })
    await admin.as.mutation(setPublic, {
        organizationId,
        setlistId,
        isPublic: true,
    })

    const copyId = await admin.as.mutation(create, {
        organizationId,
        title: 'Autumn',
        copyOf: setlistId,
    })
    const [copy, original] = await read()

    expect(await order(copyId)).toBe('CAB')
    expect(copy).toMatchObject({ title: 'Autumn', isPublic: false })
    expect(original).toMatchObject({ title: 'Summer', isPublic: true })
    expect(copy!.publicId).not.toBe(original!.publicId)
})

test('renames within bounds', async () => {
    const { organizationId, admin, setlistId, read } = await seedSetlist()
    const renameTo = (title: string) =>
        admin.as.mutation(rename, { organizationId, setlistId, title })

    await renameTo(' Winter ')
    expect(await read()).toMatchObject([{ title: 'Winter' }])
    await expectRefusal(renameTo(' '), 'TEXT_REQUIRED')
    await expectRefusal(
        renameTo('x'.repeat(SETLIST_TITLE.maxLength + 1)),
        'TEXT_TOO_LONG'
    )
    await expectRefusal(
        admin.as.mutation(create, { organizationId, title: '' }),
        'TEXT_REQUIRED'
    )
})

test('an archived setlist is gone and takes no more changes', async () => {
    const { organizationId, admin, setlistId, read } = await seedSetlist()

    await admin.as.mutation(archive, { organizationId, setlistId })

    expect(await read()).toEqual([])
    await expectRefusal(
        admin.as.mutation(rename, { organizationId, setlistId, title: 'X' }),
        'NOT_FOUND'
    )
    await expectRefusal(
        admin.as.mutation(create, {
            organizationId,
            title: 'X',
            copyOf: setlistId,
        }),
        'NOT_FOUND'
    )
})

test('only an admin of that organization changes setlists', async () => {
    const t = createTest()
    const { organizationId, member, setlistId, songs } = await seedSetlist(t)
    const other = await seedSetlist(t, 'other')
    const foreign = { organizationId: other.organizationId, setlistId }

    await expectRefusal(
        member.as.mutation(create, { organizationId, title: 'X' }),
        'ADMIN_ONLY'
    )

    const foreignActs = [
        other.admin.as.mutation(rename, { ...foreign, title: 'X' }),
        other.admin.as.mutation(setPublic, { ...foreign, isPublic: true }),
        other.admin.as.mutation(archive, foreign),
        other.admin.as.mutation(moveSong, {
            ...foreign,
            songId: songs.A,
            beforeSongId: null,
        }),
        other.admin.as.mutation(setSong, {
            ...foreign,
            songId: songs.A,
            isIncluded: false,
        }),
        other.admin.as.mutation(setSong, {
            organizationId: other.organizationId,
            setlistId: other.setlistId,
            songId: songs.A,
            isIncluded: true,
        }),
    ]

    for (const act of foreignActs) {
        await expectRefusal(act, 'NOT_FOUND')
    }
})

test('anyone reads a public setlist by its public id, and only what the page shows', async () => {
    const t = createTest()
    const { organizationId, admin, setlistId, songs, read } = await seedSetlist(
        t,
        'band'
    )
    const { publicId } = (await read())[0]!

    await admin.as.mutation(setPublic, {
        organizationId,
        setlistId,
        isPublic: true,
    })
    await admin.as.mutation(api.catalog.song.setFavorite, {
        organizationId,
        songId: songs.B,
        isFavorite: true,
    })

    const song = { artist: 'Band', genre: 'Rock', isFavorite: false }

    expect(await t.query(readPublic, { publicId })).toEqual({
        title: 'Summer',
        band: 'band',
        songs: [
            { ...song, title: 'A' },
            { ...song, title: 'B', isFavorite: true },
            { ...song, title: 'C' },
        ],
    })
})

test('a setlist that is not public, no longer public or archived has no public page', async () => {
    const t = createTest()
    const { organizationId, admin, setlistId, read } = await seedSetlist(t)
    const { publicId } = (await read())[0]!
    const open = () => t.query(readPublic, { publicId })
    const show = (isPublic: boolean) =>
        admin.as.mutation(setPublic, { organizationId, setlistId, isPublic })

    expect(await open()).toBeNull()
    await show(true)
    expect(await open()).not.toBeNull()
    await show(false)
    expect(await open()).toBeNull()
    await show(true)
    await admin.as.mutation(archive, { organizationId, setlistId })
    expect(await open()).toBeNull()
    expect(await t.query(readPublic, { publicId: 'unknown' })).toBeNull()
})

test('the website lists the songs of one setlist, which an admin chooses', async () => {
    const { t, organizationId, admin, member, setlistId, read } =
        await seedSetlistWithTest()
    const other = await admin.as.mutation(create, {
        organizationId,
        title: 'Winter',
    })
    const website = () => t.query(readWebsite, { organizationSlug: 'band' })
    const put = (id: Id<'setlist'>, isOnWebsite: boolean) =>
        admin.as.mutation(setOnWebsite, {
            organizationId,
            setlistId: id,
            isOnWebsite,
        })
    const onWebsite = async () =>
        (await read()).filter((setlist) => setlist.isOnWebsite)

    expect(await website()).toEqual([])
    expect(await t.query(readWebsite, { organizationSlug: 'nobody' })).toEqual(
        []
    )

    await put(setlistId, true)
    expect(await website()).toEqual(
        ['A', 'B', 'C'].map((title) => ({
            artist: 'Band',
            title,
            genre: 'Rock',
        }))
    )

    await put(other, true)
    expect(await onWebsite()).toMatchObject([{ _id: other }])
    expect(await website()).toEqual([])

    await put(setlistId, false)
    expect(await onWebsite()).toMatchObject([{ _id: other }])

    await expectRefusal(
        member.as.mutation(setOnWebsite, {
            organizationId,
            setlistId,
            isOnWebsite: true,
        }),
        'ADMIN_ONLY'
    )

    await put(setlistId, true)
    await admin.as.mutation(archive, { organizationId, setlistId })
    expect(await website()).toEqual([])
    await expectRefusal(put(setlistId, true), 'NOT_FOUND')
})

test('a setlist of another organization cannot go on the website', async () => {
    const { t, organizationId, admin } = await seedSetlistWithTest()
    const theirs = await seedSetlist(t, 'other')

    await expectRefusal(
        admin.as.mutation(setOnWebsite, {
            organizationId,
            setlistId: theirs.setlistId,
            isOnWebsite: true,
        }),
        'NOT_FOUND'
    )
})

async function seedSetlistWithTest() {
    const t = createTest()

    return { t, ...(await seedSetlist(t)) }
}
