import { expect, test } from 'vitest'
import { api } from '../_generated/api'
import { createTest, seedOrganization, seedUser } from '../lib/test.setup'
import { syncAuthUserCreated, syncAuthUserUpdated } from './userModel'

test('me is null without a user row', async () => {
    const t = createTest()

    expect(await t.query(api.identity.user.me)).toBeNull()
    expect(
        await t.withIdentity({ subject: 'gone' }).query(api.identity.user.me)
    ).toBeNull()
})

test('me lists only the memberships of the caller', async () => {
    const t = createTest()
    const { admin } = await seedOrganization(t)
    const { as: outsider } = await seedUser(t, 'outsider')

    expect(await admin.as.query(api.identity.user.me)).toMatchObject({
        user: { name: 'band-admin' },
        memberships: [{ role: 'admin', organization: { slug: 'band' } }],
    })
    expect(await outsider.query(api.identity.user.me)).toMatchObject({
        memberships: [],
    })
})

test('a first sign-in links the row seeded for that address and keeps its name', async () => {
    const t = createTest()

    const users = await t.run(async (ctx) => {
        await ctx.db.insert('user', { email: 'ada@band.test', name: 'Ada' })
        const authUser = { _id: 'auth_ada', email: 'Ada@band.test', name: '' }
        await syncAuthUserCreated(ctx, authUser)
        await syncAuthUserUpdated(ctx, authUser)

        return ctx.db.query('user').collect()
    })

    expect(users).toMatchObject([
        { authId: 'auth_ada', email: 'ada@band.test', name: 'Ada' },
    ])
})
