import { makeFunctionReference } from 'convex/server'
import { describe, expect, test } from 'vitest'
import type { Id } from '../_generated/dataModel'
import {
    adminMutation,
    adminQuery,
    memberMutation,
    memberQuery,
    userMutation,
    userQuery,
} from './functions'
import {
    createTest,
    expectRefusal,
    seedOrganization,
    seedUser,
} from './test.setup'

const handler = async (ctx: {
    user: { name: string }
    organization?: { slug: string }
}) => [ctx.user.name, ctx.organization?.slug ?? null]

const probes = {
    userQuery: userQuery({ args: {}, handler }),
    userMutation: userMutation({ args: {}, handler }),
    memberQuery: memberQuery({ args: {}, handler }),
    memberMutation: memberMutation({ args: {}, handler }),
    adminQuery: adminQuery({ args: {}, handler }),
    adminMutation: adminMutation({ args: {}, handler }),
}

type Args = { organizationId?: Id<'organization'> }
type Caller = Pick<ReturnType<typeof createTest>, 'query' | 'mutation'>

function call(caller: Caller, builder: keyof typeof probes, args: Args) {
    const path = `lib/probes:${builder}`

    return builder.endsWith('Query')
        ? caller.query(makeFunctionReference<'query', Args>(path), args)
        : caller.mutation(makeFunctionReference<'mutation', Args>(path), args)
}

const createProbeTest = () =>
    createTest({ '../lib/probes.ts': async () => probes })

describe.each(['userQuery', 'userMutation'] as const)('%s', (builder) => {
    test('refuses a caller without a session', async () => {
        await expectRefusal(
            call(createProbeTest(), builder, {}),
            'NOT_SIGNED_IN'
        )
    })

    test('refuses a session without a user row', async () => {
        const stranger = createProbeTest().withIdentity({ subject: 'gone' })

        await expectRefusal(call(stranger, builder, {}), 'NOT_SIGNED_IN')
    })

    test('hands over the user', async () => {
        const { as } = await seedUser(createProbeTest(), 'ada')

        expect((await call(as, builder, {}))[0]).toBe('ada')
    })
})

describe.each([
    'memberQuery',
    'memberMutation',
    'adminQuery',
    'adminMutation',
] as const)('%s', (builder) => {
    test('refuses a caller without a session', async () => {
        const t = createProbeTest()
        const { organizationId } = await seedOrganization(t)

        await expectRefusal(
            call(t, builder, { organizationId }),
            'NOT_SIGNED_IN'
        )
    })

    test('answers an admin of another organization as if there were none', async () => {
        const t = createProbeTest()
        const { organizationId } = await seedOrganization(t)
        const other = await seedOrganization(t, 'other')

        await expectRefusal(
            call(other.admin.as, builder, { organizationId }),
            'NOT_FOUND'
        )
    })

    test('hands an admin their organization', async () => {
        const t = createProbeTest()
        const { organizationId, admin } = await seedOrganization(t)

        expect(await call(admin.as, builder, { organizationId })).toEqual([
            'band-admin',
            'band',
        ])
    })
})

test.each(['memberQuery', 'memberMutation'] as const)(
    '%s serves a member',
    async (builder) => {
        const t = createProbeTest()
        const { organizationId, member } = await seedOrganization(t)

        expect(await call(member.as, builder, { organizationId })).toEqual([
            'band-member',
            'band',
        ])
    }
)

test.each(['adminQuery', 'adminMutation'] as const)(
    '%s refuses a member',
    async (builder) => {
        const t = createProbeTest()
        const { organizationId, member } = await seedOrganization(t)

        await expectRefusal(
            call(member.as, builder, { organizationId }),
            'ADMIN_ONLY'
        )
    }
)
