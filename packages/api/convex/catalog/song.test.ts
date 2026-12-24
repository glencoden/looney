import { SONG_TITLE } from '@looney/domain/catalog'
import { expect, test } from 'vitest'
import { api } from '../_generated/api'
import { createTest, expectRefusal, seedOrganization } from '../lib/test.setup'

const { list, get, create, update, setFavorite, archive } = api.catalog.song

const ACE = {
    artist: 'Motörhead',
    title: 'Ace Of Spades',
    genre: 'Rock',
    lyrics: 'If you like to gam\u2027ble',
}

async function seedSong(t = createTest(), slug?: string) {
    const band = await seedOrganization(t, slug)
    const { organizationId, admin } = band
    const songId = await admin.as.mutation(create, { organizationId, ...ACE })

    return { ...band, songId }
}

test('lists songs without their lyrics, and reads one with them', async () => {
    const { organizationId, member, songId } = await seedSong()
    const { lyrics, ...listed } = ACE

    expect(await member.as.query(list, { organizationId })).toEqual([
        { _id: songId, ...listed, isFavorite: false },
    ])
    expect(await member.as.query(get, { organizationId, songId })).toEqual({
        _id: songId,
        ...listed,
        lyrics,
        isFavorite: false,
    })
})

test('an address that names no song here reads as null', async () => {
    const t = createTest()
    const { songId } = await seedSong(t)
    const { organizationId, admin } = await seedOrganization(t, 'other')

    for (const address of [songId, 'nonsense']) {
        expect(
            await admin.as.query(get, { organizationId, songId: address })
        ).toBeNull()
    }
})

test('updates a song, adopts the spelling of a genre and cleans the lyrics', async () => {
    const { organizationId, admin, member, songId } = await seedSong()
    const other = await admin.as.mutation(create, {
        organizationId,
        ...ACE,
        genre: ' rock ',
    })

    await admin.as.mutation(update, {
        organizationId,
        songId,
        ...ACE,
        title: ' Overkill ',
        lyrics: '\u2027On\u2027ly way\r\n',
    })

    expect(
        await member.as.query(get, { organizationId, songId })
    ).toMatchObject({ title: 'Overkill', lyrics: 'On\u2027ly way' })
    expect(
        await member.as.query(get, { organizationId, songId: other })
    ).toMatchObject({ genre: 'Rock' })
})

test('refuses fields out of bounds', async () => {
    const { organizationId, admin, songId } = await seedSong()

    for (const field of ['artist', 'title', 'genre'] as const) {
        await expectRefusal(
            admin.as.mutation(create, { organizationId, ...ACE, [field]: ' ' }),
            'TEXT_REQUIRED'
        )
    }

    await expectRefusal(
        admin.as.mutation(update, {
            organizationId,
            songId,
            ...ACE,
            title: 'x'.repeat(SONG_TITLE.maxLength + 1),
        }),
        'TEXT_TOO_LONG'
    )
})

test('marks a favourite', async () => {
    const { organizationId, admin, member, songId } = await seedSong()

    await admin.as.mutation(setFavorite, {
        organizationId,
        songId,
        isFavorite: true,
    })

    expect(await member.as.query(list, { organizationId })).toMatchObject([
        { isFavorite: true },
    ])
})

test('an archived song is gone from the list and from every setlist', async () => {
    const { organizationId, admin, member, songId } = await seedSong()
    const setlistId = await admin.as.mutation(api.catalog.setlist.create, {
        organizationId,
        title: 'Summer',
    })

    await admin.as.mutation(api.catalog.setlist.setSong, {
        organizationId,
        setlistId,
        songId,
        isIncluded: true,
    })
    await admin.as.mutation(archive, { organizationId, songId })

    expect(await member.as.query(list, { organizationId })).toEqual([])
    expect(await member.as.query(get, { organizationId, songId })).toBeNull()
    expect(
        await member.as.query(api.catalog.setlist.list, { organizationId })
    ).toMatchObject([{ songIds: [] }])
    await expectRefusal(
        admin.as.mutation(archive, { organizationId, songId }),
        'NOT_FOUND'
    )
})

test('only an admin of that organization changes songs', async () => {
    const t = createTest()
    const { organizationId, member, songId } = await seedSong(t)
    const other = await seedOrganization(t, 'other')
    const own = { organizationId, songId }
    const foreign = { organizationId: other.organizationId, songId }

    await expectRefusal(
        member.as.mutation(create, { organizationId, ...ACE }),
        'ADMIN_ONLY'
    )
    await expectRefusal(
        member.as.mutation(setFavorite, { ...own, isFavorite: true }),
        'ADMIN_ONLY'
    )
    await expectRefusal(
        other.admin.as.mutation(update, { ...foreign, ...ACE }),
        'NOT_FOUND'
    )
    await expectRefusal(
        other.admin.as.mutation(setFavorite, { ...foreign, isFavorite: true }),
        'NOT_FOUND'
    )
    await expectRefusal(other.admin.as.mutation(archive, foreign), 'NOT_FOUND')
})
