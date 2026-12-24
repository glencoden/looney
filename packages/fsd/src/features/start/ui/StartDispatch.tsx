'use client'

import { api } from '@looney/api/convex'
import { Button } from '@looney/ui/components/button'
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@looney/ui/components/card'
import { useConvexAuth } from 'convex/react'
import { useEffect, type ReactNode } from 'react'
import { SignOutButton } from '../../../shared/auth'
import { useAuthenticatedQuery } from '../../../shared/convex'

const homeOf = (organizationSlug: string) => `/${organizationSlug}/events`

/** Where every new sign-in session lands and is sent on from. */
export function StartDispatch({
    navigate,
    pending,
}: {
    navigate: (path: string) => void
    pending: ReactNode
}) {
    const { isLoading, isAuthenticated } = useConvexAuth()
    const me = useAuthenticatedQuery(api.identity.user.me, {})

    const onlyMembership =
        me?.memberships.length === 1 ? me.memberships[0] : undefined
    const onlyHome = onlyMembership && homeOf(onlyMembership.organization.slug)

    useEffect(() => {
        if (onlyHome) {
            navigate(onlyHome)
        }
    }, [navigate, onlyHome])

    // The route gate reads only the cookie and sends its holder back here,
    // so a cookie whose session has ended needs a way out on this screen.
    if ((!isLoading && !isAuthenticated) || me === null) {
        return (
            <StartCard title="Your sign-in has expired">
                <SignOutButton to="/sign-in" variant="default">
                    Sign in again
                </SignOutButton>
            </StartCard>
        )
    }

    if (me === undefined || onlyHome) {
        return pending
    }

    if (me.memberships.length === 0) {
        return (
            <StartCard title="You are not a member yet">
                <p className="font-semibold break-words">{me.user.email}</p>
                <SignOutButton to="/sign-in" variant="outline">
                    Sign out
                </SignOutButton>
            </StartCard>
        )
    }

    return (
        <StartCard title="Choose an organization">
            {me.memberships.map(({ organization }) => (
                <Button
                    key={organization._id}
                    variant="outline"
                    className="h-auto min-h-12 justify-start py-2 text-left whitespace-normal"
                    onClick={() => navigate(homeOf(organization.slug))}
                >
                    <span className="min-w-0 break-words">
                        {organization.name}
                    </span>
                </Button>
            ))}
            <SignOutButton to="/sign-in" variant="link">
                Sign out
            </SignOutButton>
        </StartCard>
    )
}

function StartCard({
    title,
    children,
}: {
    title: string
    children: ReactNode
}) {
    return (
        <Card className="w-full max-w-sm">
            <CardHeader>
                <CardTitle>{title}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
                {children}
            </CardContent>
        </Card>
    )
}
