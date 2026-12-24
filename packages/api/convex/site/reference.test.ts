import { REFERENCE_LOGO_MAX_BYTES } from '@looney/domain/site'
import { expect, test } from 'vitest'
import { api, internal } from '../_generated/api'
import type { Id } from '../_generated/dataModel'
import {
    createTest,
    expectRefusal,
    seedOrganization,
    type Test,
} from '../lib/test.setup'

const { list, listPublic, add, replaceLogo, update, move, remove } =
    api.site.reference

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1])
const SVG =
    '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h1v1z"/></svg>'

const upload = (t: Test, content: BlobPart, type = 'text/html') =>
    t.run((ctx) => ctx.storage.store(new Blob([content], { type })))

const storedFiles = (t: Test) =>
    t.run((ctx) => ctx.db.system.query('_storage').collect())

async function seedReferences(t: Test = createTest(), slug?: string) {
    const band = await seedOrganization(t, slug)
    const { organizationId, admin } = band
    const ids = {} as Record<'A' | 'B' | 'C', Id<'reference'>>

    for (const name of ['A', 'B', 'C'] as const) {
        ids[name] = await admin.as.action(add, {
            organizationId,
            name,
            url: '',
            uploadId: await upload(t, PNG),
        })
    }

    return {
        t,
        ...band,
        ids,
        order: async () =>
            (await admin.as.query(list, { organizationId }))
                .map(({ name }) => name)
                .join(''),
    }
}

test('a reference keeps its logo under the type the content has', async () => {
    const t = createTest()
    const { organizationId, admin } = await seedOrganization(t)

    await admin.as.action(add, {
        organizationId,
        name: ' Vice ',
        url: 'vice.com',
        uploadId: await upload(t, PNG),
    })
    await admin.as.action(add, {
        organizationId,
        name: 'Hilti',
        url: '',
        uploadId: await upload(t, SVG, 'image/png'),
    })

    expect(await t.query(listPublic, { organizationSlug: 'band' })).toEqual([
        {
            name: 'Vice',
            url: 'https://vice.com',
            logoUrl: expect.any(String),
            isVector: false,
        },
        { name: 'Hilti', url: '', logoUrl: expect.any(String), isVector: true },
    ])
    expect(
        (await storedFiles(t)).map(({ contentType }) => contentType)
    ).toEqual(['image/png', 'image/svg+xml'])
    expect(await t.query(listPublic, { organizationSlug: 'nobody' })).toEqual(
        []
    )
})

test('a file that is no safe logo is refused and deleted', async () => {
    const t = createTest()
    const { organizationId, admin } = await seedOrganization(t)
    const adding = async (content: BlobPart, name = 'X', url = '') =>
        admin.as.action(add, {
            organizationId,
            name,
            url,
            uploadId: await upload(t, content, 'image/png'),
        })

    await expectRefusal(adding('<html></html>'), 'LOGO_NOT_AN_IMAGE')
    await expectRefusal(
        adding(SVG.replace('<path', '<script/><path')),
        'LOGO_UNSAFE'
    )
    await expectRefusal(
        adding(new Uint8Array(REFERENCE_LOGO_MAX_BYTES + 1)),
        'LOGO_TOO_LARGE'
    )

    expect(await storedFiles(t)).toEqual([])
    expect(await admin.as.query(list, { organizationId })).toEqual([])
})

test('a name or address out of bounds is refused before the logo is kept', async () => {
    const t = createTest()
    const { organizationId, admin } = await seedOrganization(t)
    const adding = async (name: string, url: string) =>
        admin.as.action(add, {
            organizationId,
            name,
            url,
            uploadId: await upload(t, PNG),
        })

    await expectRefusal(adding(' ', ''), 'TEXT_REQUIRED')
    await expectRefusal(adding('x'.repeat(81), ''), 'TEXT_TOO_LONG')
    await expectRefusal(
        adding('X', 'javascript:alert(1)'),
        'WEB_ADDRESS_INVALID'
    )

    expect(await admin.as.query(list, { organizationId })).toEqual([])
    expect(
        (await storedFiles(t)).filter(
            ({ contentType }) => contentType === 'image/png'
        )
    ).toEqual([])
})

test('replacing a logo deletes the old one, and a bad file changes nothing', async () => {
    const { t, organizationId, admin, ids } = await seedReferences()
    const logoOf = async () => (await t.run((ctx) => ctx.db.get(ids.A)))!.logoId
    const before = await logoOf()

    await expectRefusal(
        admin.as.action(replaceLogo, {
            organizationId,
            referenceId: ids.A,
            uploadId: await upload(t, 'nothing'),
        }),
        'LOGO_NOT_AN_IMAGE'
    )
    expect(await logoOf()).toBe(before)

    await admin.as.action(replaceLogo, {
        organizationId,
        referenceId: ids.A,
        uploadId: await upload(t, SVG),
    })

    expect(await logoOf()).not.toBe(before)
    expect(
        await t.run((ctx) => ctx.db.system.get('_storage', before))
    ).toBeNull()
    expect(await storedFiles(t)).toHaveLength(3)
})

test('renames, links, moves and removes', async () => {
    const { t, organizationId, admin, ids, order } = await seedReferences()
    const moving = (
        referenceId: Id<'reference'>,
        beforeReferenceId: Id<'reference'> | null
    ) =>
        admin.as.mutation(move, {
            organizationId,
            referenceId,
            beforeReferenceId,
        })

    await moving(ids.C, ids.A)
    expect(await order()).toBe('CAB')
    await moving(ids.C, null)
    expect(await order()).toBe('ABC')

    await admin.as.mutation(update, {
        organizationId,
        referenceId: ids.B,
        name: 'Bee',
    })
    await admin.as.mutation(update, {
        organizationId,
        referenceId: ids.B,
        url: 'bee.example',
    })
    await expectRefusal(
        admin.as.mutation(update, {
            organizationId,
            referenceId: ids.B,
            url: 'not a link',
        }),
        'WEB_ADDRESS_INVALID'
    )
    expect((await admin.as.query(list, { organizationId }))[1]).toMatchObject({
        name: 'Bee',
        url: 'https://bee.example',
    })

    await admin.as.mutation(remove, { organizationId, referenceId: ids.A })
    expect(await order()).toBe('BeeC')
    expect(await storedFiles(t)).toHaveLength(2)
    await expectRefusal(
        admin.as.mutation(remove, { organizationId, referenceId: ids.A }),
        'NOT_FOUND'
    )
})

test('only an admin of that organization deals with references', async () => {
    const { t, organizationId, admin, member, ids } = await seedReferences()
    const other = await seedOrganization(t, 'other')
    const theirs = { organizationId: other.organizationId, referenceId: ids.A }

    await expectRefusal(member.as.query(list, { organizationId }), 'ADMIN_ONLY')
    await expectRefusal(
        member.as.action(add, {
            organizationId,
            name: 'X',
            url: '',
            uploadId: await upload(t, PNG),
        }),
        'ADMIN_ONLY'
    )
    await expectRefusal(
        member.as.mutation(remove, { organizationId, referenceId: ids.A }),
        'ADMIN_ONLY'
    )
    await expectRefusal(
        t.action(add, {
            organizationId,
            name: 'X',
            url: '',
            uploadId: await upload(t, PNG),
        }),
        'NOT_SIGNED_IN'
    )

    await expectRefusal(other.admin.as.mutation(remove, theirs), 'NOT_FOUND')
    await expectRefusal(
        other.admin.as.mutation(update, { ...theirs, name: 'Mine' }),
        'NOT_FOUND'
    )
    await expectRefusal(
        other.admin.as.mutation(move, { ...theirs, beforeReferenceId: null }),
        'NOT_FOUND'
    )
    await expectRefusal(
        other.admin.as.action(replaceLogo, {
            ...theirs,
            uploadId: await upload(t, PNG),
        }),
        'NOT_FOUND'
    )
    expect(await admin.as.query(list, { organizationId })).toHaveLength(3)
})

test('seeding adds a reference once', async () => {
    const t = createTest()

    await seedOrganization(t)

    const seed = async () =>
        t.action(internal.site.reference.seed, {
            organizationSlug: 'band',
            name: 'Vice',
            url: '',
            uploadId: await upload(t, PNG),
        })

    expect(await seed()).toBe(true)
    expect(await seed()).toBe(false)
    expect(await storedFiles(t)).toHaveLength(1)
})
