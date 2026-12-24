'use client'

import { api } from '@looney/api/convex'
import { useEffect, type ReactNode } from 'react'
import { authClient } from '../../../shared/auth'
import { useAuthenticatedQuery } from '../../../shared/convex'
import { MembershipContext, membershipIn } from '../model/current-membership'

/**
 * Resolves the organization a route names for the signed-in user. Its
 * children render while that is still loading.
 */
export function MembershipScope({
    organizationSlug,
    missing,
    onSignedOut,
    children,
}: {
    organizationSlug: string
    /** Shown alike for an unknown organization and one the user is not in. */
    missing: ReactNode
    onSignedOut: () => void
    children: ReactNode
}) {
    const me = useAuthenticatedQuery(api.identity.user.me, {})
    const session = authClient.useSession()

    // Convex also reports nobody signed in while the token cannot be fetched
    // offline. Only the sign-in session itself says that it has ended.
    const isSignedOut =
        me === null || (!session.isPending && !session.error && !session.data)

    useEffect(() => {
        if (isSignedOut) {
            onSignedOut()
        }
    }, [isSignedOut, onSignedOut])

    const membership = me ? membershipIn(me, organizationSlug) : undefined

    if (membership === null) {
        return missing
    }

    return <MembershipContext value={membership}>{children}</MembershipContext>
}
