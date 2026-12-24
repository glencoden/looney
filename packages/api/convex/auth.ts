import { isTestIdentityEmail, normalizeEmail } from '@looney/domain/identity'
import { refusalCodeOf } from '@looney/domain/refusal'
import {
    createClient,
    type AuthFunctions,
    type GenericCtx,
} from '@convex-dev/better-auth'
import { convex } from '@convex-dev/better-auth/plugins'
import { requireActionCtx } from '@convex-dev/better-auth/utils'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { betterAuth } from 'better-auth/minimal'
import { emailOTP } from 'better-auth/plugins'
import { ConvexError } from 'convex/values'
import { components, internal } from './_generated/api'
import type { DataModel } from './_generated/dataModel'
import { betterAuthProvider } from './auth.config'
import { syncAuthUserCreated, syncAuthUserUpdated } from './identity/userModel'

const siteUrl = process.env.SITE_URL

if (!siteUrl) {
    throw new Error(
        'SITE_URL is not set on this deployment, so Better Auth cannot build its redirect URLs'
    )
}

// Google is offered only with both halves present: Better Auth accepts a
// half-configured provider and fails at the redirect.
const googleClientId = process.env.GOOGLE_CLIENT_ID
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET

const OTP_VALID_MINUTES = 5

const authFunctions: AuthFunctions = internal.auth

// The triggers run in the transaction that writes the auth row, so an
// identity never exists without its app `user` row.
export const authComponent = createClient<DataModel>(components.betterAuth, {
    authFunctions,
    triggers: {
        user: {
            onCreate: async (ctx, doc) => {
                await syncAuthUserCreated(ctx, doc)
            },
            onUpdate: async (ctx, newDoc) => {
                await syncAuthUserUpdated(ctx, newDoc)
            },
        },
    },
})

export const { onCreate, onUpdate, onDelete } = authComponent.triggersApi()

async function claimSignInCode(ctx: GenericCtx<DataModel>, body: unknown) {
    const email =
        typeof body === 'object' && body !== null && 'email' in body
            ? String(body.email)
            : ''
    try {
        await requireActionCtx(ctx).runMutation(
            internal.identity.signInCode.claim,
            { email }
        )
    } catch (error) {
        if (
            error instanceof ConvexError &&
            refusalCodeOf(error.data) === 'RATE_LIMITED'
        ) {
            throw new APIError('TOO_MANY_REQUESTS')
        }

        throw error
    }
}

export const createAuth = (ctx: GenericCtx<DataModel>) =>
    betterAuth({
        baseURL: siteUrl,
        database: authComponent.adapter(ctx),
        trustedOrigins: [siteUrl],
        socialProviders:
            googleClientId && googleClientSecret
                ? {
                      google: {
                          clientId: googleClientId,
                          clientSecret: googleClientSecret,
                      },
                  }
                : {},
        hooks: {
            // Better Auth swallows what `sendVerificationOTP` throws and has
            // by then replaced the code before it.
            before: createAuthMiddleware(async ({ path, body }) => {
                if (path === '/email-otp/send-verification-otp') {
                    await claimSignInCode(ctx, body)
                }
            }),
        },
        plugins: [
            convex({ authConfig: { providers: [betterAuthProvider] } }),
            emailOTP({
                expiresIn: OTP_VALID_MINUTES * 60,
                sendVerificationOTP: async ({ email, otp, type }) => {
                    if (type !== 'sign-in') {
                        throw new Error(
                            `Better Auth asked for a '${type}' code, and only sign-in codes have mail copy`
                        )
                    }

                    const actionCtx = requireActionCtx(ctx)

                    if (
                        process.env.E2E_SECRET &&
                        isTestIdentityEmail(normalizeEmail(email))
                    ) {
                        await actionCtx.runMutation(
                            internal.identity.testIdentity.recordCode,
                            { email, code: otp }
                        )

                        return
                    }

                    await actionCtx.runAction(
                        internal.identity.signInCode.send,
                        {
                            to: email,
                            code: otp,
                            validMinutes: OTP_VALID_MINUTES,
                        }
                    )
                },
            }),
        ],
    })
