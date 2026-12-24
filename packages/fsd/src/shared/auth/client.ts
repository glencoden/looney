import { convexClient } from '@convex-dev/better-auth/client/plugins'
import { emailOTPClient } from 'better-auth/client/plugins'
import { createAuthClient } from 'better-auth/react'

// No `baseURL`: every call goes to the serving app's own `/api/auth/*`, so a
// preview deployment reaches its own origin.
export const authClient = createAuthClient({
    plugins: [convexClient(), emailOTPClient()],
})
