'use client'

import { api } from '@looney/api/convex'
import { Button } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import { useConvexAuth, useQuery } from 'convex/react'
import { useState, type ReactNode } from 'react'
import { EmailCodeSignIn } from '../../../features/sign-in'
import { SignOutButton } from '../../../shared/auth'
import { useAuthenticatedQuery } from '../../../shared/convex'
import { invitationStep, type Visitor } from '../model/invitation-step'
import { AcceptInvitation } from './AcceptInvitation'
import { InvitationCard } from './InvitationCard'

/** Where an invitation mail leads. Signing in here is accepting. */
export function Invitation({
    secret,
    logo,
    navigate,
}: {
    secret: string
    logo: ReactNode
    navigate: (path: string) => void
}) {
    const visitor = useVisitor()
    const invitation = useQuery(
        api.organization.membershipInvitation.bySecret,
        { secret }
    )
    const [now] = useState(() => Date.now())
    const current = invitationStep(invitation, visitor, now)

    // Latched, because the invitation reads as accepted by anyone from the
    // moment it is, which is before this page has moved on.
    const [isAccepting, setIsAccepting] = useState(false)

    if (current.step === 'accept' && !isAccepting) {
        setIsAccepting(true)
    }

    const pending = <div className="animate-pulse">{logo}</div>

    if (isAccepting) {
        return (
            <AcceptInvitation
                secret={secret}
                logo={logo}
                pending={pending}
                navigate={navigate}
            />
        )
    }

    if (current.step === 'loading') {
        return pending
    }

    if (current.step === 'sign-in') {
        const { organizationName, email } = current.invitation

        return (
            <>
                {logo}
                <EmailCodeSignIn
                    title={`Join ${organizationName}`}
                    address={email}
                    target={`/invitation/${secret}`}
                />
            </>
        )
    }

    if (current.step === 'other-account') {
        return (
            <InvitationCard logo={logo} title="This invitation is for">
                <Text strong className="break-words">
                    {current.invitation.email}
                </Text>
                <SignOutButton to={`/invitation/${secret}`} variant="default">
                    Switch account
                </SignOutButton>
            </InvitationCard>
        )
    }

    if (current.step === 'expired') {
        return (
            <InvitationCard logo={logo} title="This invitation has expired">
                <Text variant="support">
                    An admin of {current.invitation.organizationName} can send
                    it again.
                </Text>
            </InvitationCard>
        )
    }

    return (
        <InvitationCard
            logo={logo}
            title={
                current.step === 'accepted'
                    ? 'This invitation has been accepted'
                    : 'This invitation does not exist'
            }
        >
            <Button onClick={() => navigate('/start')}>To the start</Button>
        </InvitationCard>
    )
}

function useVisitor(): Visitor {
    const { isLoading, isAuthenticated } = useConvexAuth()
    const me = useAuthenticatedQuery(api.identity.user.me, {})

    // A session is checked again whenever the tab regains focus, as it does
    // after fetching the code from a mailbox. The form must outlast that.
    const [isChecked, setIsChecked] = useState(false)

    if (!isLoading && !isChecked) {
        setIsChecked(true)
    }

    if (isAuthenticated) {
        return me === undefined
            ? { status: 'unknown' }
            : { status: 'signed-in', email: me?.user.email ?? null }
    }

    return { status: isChecked ? 'signed-out' : 'unknown' }
}
