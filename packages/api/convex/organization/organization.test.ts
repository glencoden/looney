import { expect, test } from 'vitest'
import { api, internal } from '../_generated/api'
import { createTest, expectRefusal, seedOrganization } from '../lib/test.setup'

const { getLegacyJoinSecret, rename, setLegacyJoinSecret } =
    api.organization.organization

test('seeding founds an organization once and leaves a standing one alone', async () => {
    const t = createTest()
    const { seed } = internal.organization.organization

    await t.mutation(seed, { name: 'Band', slug: 'band' })
    await t.mutation(seed, { name: 'Other name', slug: 'band' })

    expect(
        await t.run((ctx) => ctx.db.query('organization').collect())
    ).toMatchObject([{ name: 'Band', slug: 'band' }])
})

test('an admin renames the organization within bounds', async () => {
    const t = createTest()
    const { organizationId, admin, member } = await seedOrganization(t)

    await admin.as.mutation(rename, { organizationId, name: ' Ada’s band ' })
    await expectRefusal(
        admin.as.mutation(rename, { organizationId, name: ' ' }),
        'TEXT_REQUIRED'
    )
    await expectRefusal(
        member.as.mutation(rename, { organizationId, name: 'Mine' }),
        'ADMIN_ONLY'
    )

    expect(await t.run((ctx) => ctx.db.get(organizationId))).toMatchObject({
        name: 'Ada’s band',
        slug: 'band',
    })
})

test('an admin sets the legacy join secret, which one organization holds', async () => {
    const t = createTest()
    const { organizationId, admin, member } = await seedOrganization(t)
    const other = await seedOrganization(t, 'other')
    const set = (secret: string) =>
        admin.as.mutation(setLegacyJoinSecret, { organizationId, secret })
    const read = () => admin.as.query(getLegacyJoinSecret, { organizationId })

    expect(await read()).toBe('')
    await set(' abc ')
    await set('abc')
    expect(await read()).toBe('abc')

    await expectRefusal(set('two words'), 'SECRET_INVALID')
    await expectRefusal(set('x'.repeat(201)), 'TEXT_TOO_LONG')
    await expectRefusal(
        other.admin.as.mutation(setLegacyJoinSecret, {
            organizationId: other.organizationId,
            secret: 'abc',
        }),
        'SECRET_TAKEN'
    )
    await expectRefusal(
        member.as.mutation(setLegacyJoinSecret, {
            organizationId,
            secret: 'mine',
        }),
        'ADMIN_ONLY'
    )

    await set('')
    expect(await read()).toBe('')
})
