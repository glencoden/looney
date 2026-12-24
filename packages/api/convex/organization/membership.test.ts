import { expect, test } from 'vitest'
import { api, internal } from '../_generated/api'
import {
    createTest,
    expectRefusal,
    seedOrganization,
    seedUser,
} from '../lib/test.setup'

const { list, changeRole, remove, leave } = api.organization.membership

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

test('any member sees everyone in the organization, and only them', async () => {
    const t = createTest()
    const { organizationId, member } = await seedOrganization(t)

    await seedOrganization(t, 'other')

    expect(await member.as.query(list, { organizationId })).toMatchObject([
        { role: 'admin', user: { email: 'band-admin@band.test' } },
        { role: 'member', user: { email: 'band-member@band.test' } },
    ])
})

test('the last admin stays, whichever way they would go', async () => {
    const t = createTest()
    const { organizationId, admin, member } = await seedOrganization(t)
    const { userId } = admin

    await expectRefusal(
        admin.as.mutation(changeRole, {
            organizationId,
            userId,
            role: 'member',
        }),
        'LAST_ADMIN'
    )
    await expectRefusal(
        admin.as.mutation(remove, { organizationId, userId }),
        'LAST_ADMIN'
    )
    await expectRefusal(
        admin.as.mutation(leave, { organizationId }),
        'LAST_ADMIN'
    )

    await admin.as.mutation(changeRole, {
        organizationId,
        userId: member.userId,
        role: 'admin',
    })
    await admin.as.mutation(leave, { organizationId })

    expect(await member.as.query(list, { organizationId })).toMatchObject([
        { role: 'admin', user: { _id: member.userId } },
    ])
})

test('promoting the last admin again changes nothing', async () => {
    const t = createTest()
    const { organizationId, admin } = await seedOrganization(t)

    await admin.as.mutation(changeRole, {
        organizationId,
        userId: admin.userId,
        role: 'admin',
    })

    expect(await admin.as.query(list, { organizationId })).toHaveLength(2)
})

test('a removed member is out at once', async () => {
    const t = createTest()
    const { organizationId, admin, member } = await seedOrganization(t)

    await admin.as.mutation(remove, { organizationId, userId: member.userId })

    await expectRefusal(member.as.query(list, { organizationId }), 'NOT_FOUND')
})

test('a member may leave, and may change nobody else', async () => {
    const t = createTest()
    const { organizationId, admin, member } = await seedOrganization(t)
    const { userId } = admin

    await expectRefusal(
        member.as.mutation(remove, { organizationId, userId }),
        'ADMIN_ONLY'
    )
    await expectRefusal(
        member.as.mutation(changeRole, {
            organizationId,
            userId,
            role: 'member',
        }),
        'ADMIN_ONLY'
    )
    await member.as.mutation(leave, { organizationId })

    expect(await admin.as.query(list, { organizationId })).toHaveLength(1)
})

test('an admin reaches nobody outside the organization', async () => {
    const t = createTest()
    const { organizationId, admin } = await seedOrganization(t)
    const { userId } = await seedUser(t, 'outsider')

    await expectRefusal(
        admin.as.mutation(remove, { organizationId, userId }),
        'NOT_FOUND'
    )
    await expectRefusal(
        admin.as.mutation(changeRole, {
            organizationId,
            userId,
            role: 'admin',
        }),
        'NOT_FOUND'
    )
})
