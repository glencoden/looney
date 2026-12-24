import { isTestIdentityEmail, normalizeEmail } from '@looney/domain/identity'
import { internal } from '../_generated/api'
import { httpAction, type ActionCtx } from '../_generated/server'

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
    act: (ctx: ActionCtx, email: string) => Promise<Response>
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

        return act(ctx, email)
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
