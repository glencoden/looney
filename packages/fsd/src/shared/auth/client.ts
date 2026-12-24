import { convexClient } from '@convex-dev/better-auth/client/plugins'
import { emailOTPClient } from 'better-auth/client/plugins'
import { createAuthClient } from 'better-auth/react'

// No `baseURL`: every call goes to the serving app's own `/api/auth/*`, so a
// preview deployment reaches its own origin.
export const authClient = createAuthClient({
    plugins: [convexClient(), emailOTPClient()],
})

/**
 * The error of an auth call, or null. Better Auth resolves with an error the
 * server gave and rejects when no answer arrived: that one has status 0 here.
 */
export async function authErrorOf(
    call: Promise<{ error: { status: number } | null }>
): Promise<{ status: number } | null> {
    try {
        return (await call).error
    } catch {
        return { status: 0 }
    }
}
