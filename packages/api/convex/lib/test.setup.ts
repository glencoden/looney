/// <reference types="vite/client" />
import betterAuthTest from '@convex-dev/better-auth/test'
import rateLimiterTest from '@convex-dev/rate-limiter/test'
import type { RefusalCode } from '@looney/domain/refusal'
import type { MembershipRole } from '@looney/domain/organization'
import { convexTest } from 'convex-test'
import { expect } from 'vitest'
import schema from '../schema'

const modules = import.meta.glob(['../**/*.{js,ts}', '!../**/*.*.*'])

/** `extraModules` adds functions that exist only in a test. */
export function createTest(extraModules: typeof modules = {}) {
    const t = convexTest(schema, { ...modules, ...extraModules })

    betterAuthTest.register(t)
    rateLimiterTest.register(t)

    return t
}

export type Test = ReturnType<typeof createTest>

export async function seedUser(t: Test, handle: string) {
    const authId = `auth_${handle}`
    const userId = await t.run((ctx) =>
        ctx.db.insert('user', {
            authId,
            email: `${handle}@band.test`,
            name: handle,
        })
    )

    return { userId, as: t.withIdentity({ subject: authId }) }
}

/** `as` runs functions signed in as that person. */
export async function seedOrganization(t: Test, slug = 'band') {
    const organizationId = await t.run((ctx) =>
        ctx.db.insert('organization', { name: slug, slug })
    )

    async function seedMember(role: MembershipRole) {
        const user = await seedUser(t, `${slug}-${role}`)

        await t.run((ctx) =>
            ctx.db.insert('membership', {
                organizationId,
                userId: user.userId,
                role,
            })
        )

        return user
    }

    return {
        organizationId,
        admin: await seedMember('admin'),
        member: await seedMember('member'),
    }
}

export async function expectRefusal(act: Promise<unknown>, code: RefusalCode) {
    await expect(act).rejects.toMatchObject({ data: { code } })
}
