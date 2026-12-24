import { expect, test } from 'vitest'
import { internal } from '../_generated/api'
import { createTest, expectRefusal } from '../lib/test.setup'

const ADA = {
    organizationName: 'Band',
    organizationSlug: 'band',
    email: 'Ada@band.test',
    name: 'Ada',
    role: 'member',
} as const

test('seeding twice changes the role and duplicates nothing', async () => {
    const t = createTest()

    await t.mutation(internal.organization.membership.seed, ADA)
    await t.mutation(internal.organization.membership.seed, {
        ...ADA,
        email: 'ada@band.test',
        role: 'admin',
    })

    const rows = await t.run(async (ctx) => ({
        organizations: await ctx.db.query('organization').collect(),
        users: await ctx.db.query('user').collect(),
        memberships: await ctx.db.query('membership').collect(),
    }))

    expect(rows.organizations).toHaveLength(1)
    expect(rows.users).toHaveLength(1)
    expect(rows.memberships).toMatchObject([{ role: 'admin' }])
})

test('refuses an organization name out of bounds', async () => {
    const seed = (organizationName: string) =>
        createTest().mutation(internal.organization.membership.seed, {
            ...ADA,
            organizationName,
        })

    await expectRefusal(seed(' '), 'TEXT_REQUIRED')
    await expectRefusal(seed('x'.repeat(81)), 'TEXT_TOO_LONG')
})
