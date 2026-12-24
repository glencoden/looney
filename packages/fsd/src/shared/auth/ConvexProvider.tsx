'use client'

import { ConvexProviderWithAuth, ConvexReactClient } from 'convex/react'
import type { ReactNode } from 'react'
import { useBetterAuthForConvex } from './convex-auth'

const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!)

export function ConvexProvider({ children }: { children: ReactNode }) {
    return (
        <ConvexProviderWithAuth
            client={convex}
            useAuth={useBetterAuthForConvex}
        >
            {children}
        </ConvexProviderWithAuth>
    )
}
