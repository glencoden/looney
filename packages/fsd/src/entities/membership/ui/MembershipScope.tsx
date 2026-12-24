'use client'

import { api } from '@looney/api/convex'
import { useEffect, useState, type ReactNode } from 'react'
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
    onEnded,
    children,
}: {
    organizationSlug: string
    /** Shown alike for an unknown organization and one the user is not in. */
    missing: ReactNode
    /** The person signed out, left, or was removed while they were here. */
    onEnded: () => void
    children: ReactNode
}) {
    const me = useAuthenticatedQuery(api.identity.user.me, {})
    const [enteredSlug, setEnteredSlug] = useState<string | null>(null)
    const session = authClient.useSession()

    // Convex also reports nobody signed in while the token cannot be fetched
    // offline. Only the sign-in session itself says that it has ended.
    const isSignedOut =
        me === null || (!session.isPending && !session.error && !session.data)

    const membership = me ? membershipIn(me, organizationSlug) : undefined

    if (membership && enteredSlug !== organizationSlug) {
        setEnteredSlug(organizationSlug)
    }

    const isMembershipEnded =
        membership === null && enteredSlug === organizationSlug
    const hasEnded = isSignedOut || isMembershipEnded

    useEffect(() => {
        if (hasEnded) {
            onEnded()
        }
    }, [hasEnded, onEnded])

    if (membership === null && !isMembershipEnded) {
        return missing
    }

    return (
        <MembershipContext value={membership ?? undefined}>
            {children}
        </MembershipContext>
    )
}
