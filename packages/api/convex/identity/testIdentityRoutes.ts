import { isTestIdentityEmail, normalizeEmail } from '@looney/domain/identity'
import { internal } from '../_generated/api'
import { httpAction, type ActionCtx } from '../_generated/server'
import { TEST_ORGANIZATION_SLUG } from './testIdentity'

function secretsMatch(presented: string | null, secret: string): boolean {
    if (presented === null || presented.length !== secret.length) {
        return false
    }

    let difference = 0

    for (let index = 0; index < secret.length; index++) {
        difference |= presented.charCodeAt(index) ^ secret.charCodeAt(index)
    }

    return difference === 0
}

/** Answers 404 to everyone on a deployment without `E2E_SECRET`. */
function testIdentityRoute(
    act: (ctx: ActionCtx, email: string, body: object) => Promise<Response>
) {
    return httpAction(async (ctx, request) => {
        const secret = process.env.E2E_SECRET

        if (
            !secret ||
            !secretsMatch(request.headers.get('x-e2e-secret'), secret)
        ) {
            return new Response(null, { status: 404 })
        }

        const body: unknown = await request.json().catch(() => null)
        const email =
            typeof body === 'object' &&
            body !== null &&
            'email' in body &&
            typeof body.email === 'string'
                ? normalizeEmail(body.email)
                : ''

        if (!isTestIdentityEmail(email)) {
            return new Response('Expected the email of a test identity', {
                status: 400,
            })
        }

        return act(ctx, email, body as object)
    })
}

export const takeTestIdentityCode = testIdentityRoute(async (ctx, email) =>
    Response.json({
        code: await ctx.runMutation(internal.identity.testIdentity.takeCode, {
            email,
        }),
    })
)

export const purgeTestIdentity = testIdentityRoute(async (ctx, email) => {
    await ctx.runMutation(internal.identity.testIdentity.purge, { email })

    return new Response(null, { status: 204 })
})

export const readTestIdentityMail = testIdentityRoute(async (ctx, email) =>
    Response.json({
        mail: await ctx.runQuery(internal.identity.testIdentity.latestMail, {
            email,
        }),
    })
)

/** In the test organization alone, so that the secret opens no other. */
export const grantTestIdentityRole = testIdentityRoute(
    async (ctx, email, body) => {
        await ctx.runMutation(internal.identity.testIdentity.grantRole, {
            email,
            role: 'role' in body && body.role === 'admin' ? 'admin' : 'member',
            organizationSlug: TEST_ORGANIZATION_SLUG,
        })

        return new Response(null, { status: 204 })
    }
)
