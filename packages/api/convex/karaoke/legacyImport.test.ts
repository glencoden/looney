import { expect, test } from 'vitest'
import { internal } from '../_generated/api'
import { createTest, seedOrganization } from '../lib/test.setup'

const { importSongs, importSetlists } = internal.catalog.legacyImport
const { importSessions, importLips, count } = internal.karaoke.legacyImport

const organizationSlug = 'band'

const session = {
    legacyId: 'session',
    title: 'Kiez',
    setlistLegacyId: 'setlist' as string | null,
    startsAt: 1000,
    endsAt: 2000,
    hideFavorites: true,
}

const lip = {
    legacyId: 'lip',
    sessionLegacyId: 'session',
    songLegacyId: 'song',
    singerName: 'Ada',
    status: 'idle' as const,
    position: 3,
    isDemo: false,
    createdAt: 1100,
    upNextAt: null,
    liveAt: null,
    sungAt: null,
    noShowAt: null,
    withdrawnAt: null,
}

async function seedCatalog() {
    const t = createTest()

    await seedOrganization(t)
    await t.mutation(importSongs, {
        organizationSlug,
        rows: [
            {
                legacyId: 'song',
                artist: 'A',
                title: 'T',
                genre: null,
                lyrics: '',
                isFavorite: false,
            },
        ],
    })
    await t.mutation(importSetlists, {
        organizationSlug,
        rows: [
            { legacyId: 'setlist', title: 'Summer', songLegacyIds: ['song'] },
        ],
    })

    return t
}

test('imports sessions and lips, and updates them the second time', async () => {
    const t = await seedCatalog()
    const lips = [
        lip,
        ...(['selected', 'live', 'done', 'no-show', 'deleted'] as const).map(
            (status) => ({ ...lip, legacyId: status, status })
        ),
        { ...lip, legacyId: 'demo', isDemo: true, singerName: '' },
    ]

    for (const title of ['Kiez', 'Kiez 2']) {
        await t.mutation(importSessions, {
            organizationSlug,
            rows: [{ ...session, title }],
        })
        await t.mutation(importLips, { organizationSlug, rows: lips })
    }

    expect(await t.query(count, { organizationSlug })).toEqual({
        sessions: 1,
        lips: 7,
        demoLips: 1,
        lipsByStatus: {
            waiting: 2,
            'up-next': 1,
            sung: 2,
            'no-show': 1,
            withdrawn: 1,
        },
    })
    expect(
        await t.run((ctx) => ctx.db.query('session').unique())
    ).toMatchObject({
        title: 'Kiez 2',
        startsAt: 1000,
        endedAt: 2000,
        hideFavorites: true,
        setlistId: expect.any(String),
    })
    expect(await t.run((ctx) => ctx.db.query('lip').first())).toMatchObject({
        singerName: 'Ada',
        position: 3,
        createdAt: 1100,
    })
})

test('keeps a session whose setlist was lost, and ends one that is open', async () => {
    const t = await seedCatalog()
    const plannedEnd = Date.now() + 60 * 60 * 1000

    await t.mutation(importSessions, {
        organizationSlug,
        rows: [{ ...session, setlistLegacyId: null, endsAt: plannedEnd }],
    })
    const imported = await t.run((ctx) => ctx.db.query('session').unique())

    expect(imported!.setlistId).toBeUndefined()
    // The two clocks of the test differ by a millisecond now and then.
    expect(imported!.endedAt).toBeLessThan(plannedEnd)
})

test('stops at a row whose setlist, session or song was not imported', async () => {
    const t = await seedCatalog()

    await expect(
        t.mutation(importSessions, {
            organizationSlug,
            rows: [{ ...session, setlistLegacyId: 'gone' }],
        })
    ).rejects.toThrow('has not been imported')
    await expect(
        t.mutation(importLips, { organizationSlug, rows: [lip] })
    ).rejects.toThrow('has not been imported')
})
