'use client'

import type { api } from '@looney/api/convex'
import type { FunctionReturnType } from 'convex/server'
import { createContext, use } from 'react'

export type Me = NonNullable<FunctionReturnType<typeof api.identity.user.me>>

export type Membership = Me['memberships'][number] & {
    user: Me['user']
    otherOrganizations: Me['memberships'][number]['organization'][]
}

/** Null for an organization that does not exist or that the user is not in. */
export function membershipIn(
    me: Me,
    organizationSlug: string
): Membership | null {
    const current = me.memberships.find(
        ({ organization }) => organization.slug === organizationSlug
    )

    return current
        ? {
              ...current,
              user: me.user,
              otherOrganizations: me.memberships
                  .filter((membership) => membership !== current)
                  .map(({ organization }) => organization),
          }
        : null
}

export const MembershipContext = createContext<Membership | undefined>(
    undefined
)

/** For the frame around a screen, which stands before the membership is known. */
export function useMembershipIfLoaded(): Membership | undefined {
    return use(MembershipContext)
}

/** The signed-in user's membership in the organization the route names. */
export function useMembership(): Membership {
    const membership = use(MembershipContext)

    if (!membership) {
        throw new Error(
            'useMembership was called outside a loaded MembershipScope'
        )
    }

    return membership
}
