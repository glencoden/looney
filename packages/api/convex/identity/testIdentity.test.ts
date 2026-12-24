import { testIdentityEmail } from '@looney/domain/identity'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { components, internal } from '../_generated/api'
import { createTest, seedOrganization, type Test } from '../lib/test.setup'
import { getUserByEmail } from './userModel'

const SECRET = 'secret'
const EMAIL = testIdentityEmail('test')
const REAL_EMAIL = 'ada@band.test'

const { recordCode, takeCode, recordMail, latestMail, grantRole, purge } =
    internal.identity.testIdentity

function post(t: Test, path: string, secret: string, email = EMAIL) {
    return t.fetch(path, {
        method: 'POST',
        headers: { 'x-e2e-secret': secret },
        body: JSON.stringify({ email }),
    })
}

beforeEach(() => {
    vi.stubEnv('E2E_SECRET', SECRET)
})

afterEach(() => {
    vi.unstubAllEnvs()
})

test('nothing here acts on the address of a real person', async () => {
    const t = createTest()

    await seedOrganization(t, 'looneytunez')

    const refusal = /not a test identity/

    await expect(
        t.mutation(recordCode, { email: REAL_EMAIL, code: '1' })
    ).rejects.toThrow(refusal)
    await expect(t.mutation(takeCode, { email: REAL_EMAIL })).rejects.toThrow(
        refusal
    )
    await expect(
        t.mutation(grantRole, { email: REAL_EMAIL, role: 'admin' })
    ).rejects.toThrow(refusal)
    await expect(
        t.mutation(recordMail, { to: REAL_EMAIL, subject: '', text: '' })
    ).rejects.toThrow(refusal)
    await expect(t.query(latestMail, { email: REAL_EMAIL })).rejects.toThrow(
        refusal
    )
    await expect(t.mutation(purge, { email: REAL_EMAIL })).rejects.toThrow(
        refusal
    )
})

describe('the routes', () => {
    test('hand out the latest code once', async () => {
        const t = createTest()

        await t.mutation(recordCode, { email: EMAIL, code: '111111' })
        await t.mutation(recordCode, { email: EMAIL, code: '222222' })

        const take = async () =>
            (await post(t, '/e2e/otp', SECRET)).json() as Promise<unknown>

        expect(await take()).toEqual({ code: '222222' })
        expect(await take()).toEqual({ code: null })
    })

    test.each(['/e2e/otp', '/e2e/purge'])(
        '%s is not found without the secret',
        async (path) => {
            const t = createTest()

            expect((await post(t, path, 'wrong!')).status).toBe(404)

            vi.stubEnv('E2E_SECRET', '')

            expect((await post(t, path, '')).status).toBe(404)
        }
    )

    test.each(['/e2e/otp', '/e2e/purge'])(
        '%s declines a real address',
        async (path) => {
            const response = await post(createTest(), path, SECRET, REAL_EMAIL)

            expect(response.status).toBe(400)
        }
    )
})

test('a purge removes the person and leaves the organization with its others', async () => {
    const t = createTest()
    const { organizationId, admin } = await seedOrganization(t, 'looneytunez')

    await t.mutation(grantRole, { email: EMAIL, role: 'member' })
    await t.mutation(recordCode, { email: EMAIL, code: '111111' })
    await t.mutation(recordMail, { to: EMAIL, subject: 'Hi', text: 'Ada' })
    await t.run(async (ctx) => {
        const person = await getUserByEmail(ctx, EMAIL)
        const invitation = {
            organizationId,
            secret: 'secret',
            expiresAt: 0,
            status: 'pending',
        } as const

        await ctx.db.insert('membership_invitation', {
            ...invitation,
            email: REAL_EMAIL,
            invitedByUserId: person!._id,
        })
        await ctx.db.insert('membership_invitation', {
            ...invitation,
            email: EMAIL,
            invitedByUserId: admin.userId,
        })
        await ctx.db.insert('event_lineup_slot', {
            organizationId,
            eventId: await ctx.db.insert('event', {
                organizationId,
                title: 'Wedding',
                date: '2027-02-01',
                location: '',
                locationUrl: '',
                link: '',
                contactPerson: '',
                fee: '',
                description: '',
                isPublic: false,
                publicNote: '',
            }),
            slotDefinitionId: await ctx.db.insert('slot_definition', {
                organizationId,
                name: 'Drums',
                position: 0,
            }),
            userId: person!._id,
            note: '',
            carryThere: false,
            setup: false,
            carryBack: false,
        })
    })
    await t.run((ctx) =>
        ctx.runMutation(components.betterAuth.adapter.create, {
            input: {
                model: 'user',
                data: {
                    email: EMAIL,
                    name: '',
                    emailVerified: true,
                    createdAt: 0,
                    updatedAt: 0,
                },
            },
        })
    )

    expect((await post(t, '/e2e/purge', SECRET)).status).toBe(204)

    const left = await t.run(async (ctx) => ({
        organizations: await ctx.db.query('organization').collect(),
        users: await ctx.db.query('user').collect(),
        memberships: await ctx.db.query('membership').collect(),
        codes: await ctx.db.query('test_identity_code').collect(),
        mails: await ctx.db.query('test_identity_mail').collect(),
        invitations: await ctx.db.query('membership_invitation').collect(),
        slots: await ctx.db.query('event_lineup_slot').collect(),
        authUsers: await ctx.runQuery(components.betterAuth.adapter.findMany, {
            model: 'user',
            paginationOpts: { numItems: 10, cursor: null },
        }),
    }))

    expect(left.organizations).toHaveLength(1)
    expect(left.users.map(({ email }) => email)).not.toContain(EMAIL)
    expect(left.memberships).toHaveLength(2)
    expect(left.codes).toEqual([])
    expect(left.mails).toEqual([])
    expect(left.invitations).toEqual([])
    expect(left.slots.map(({ userId }) => userId)).toEqual([undefined])
    expect(left.authUsers.page).toEqual([])
})
