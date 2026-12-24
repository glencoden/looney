import { getAuthConfigProvider } from '@convex-dev/better-auth/auth-config'
import type { AuthConfig } from 'convex/server'

export const betterAuthProvider = getAuthConfigProvider()

export default {
    providers: [betterAuthProvider],
} satisfies AuthConfig
