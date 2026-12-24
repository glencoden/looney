import { api } from '@looney/api/convex'
import { Button } from '@looney/ui/components/button'
import { useMutation } from 'convex/react'
import { useEffect, useState, type ReactNode } from 'react'
import { Refusal } from '../../../shared/ui'
import { InvitationCard } from './InvitationCard'

/** Accepts on sight, and again on request where that failed. */
export function AcceptInvitation({
    secret,
    logo,
    pending,
    navigate,
}: {
    secret: string
    logo: ReactNode
    pending: ReactNode
    navigate: (path: string) => void
}) {
    const accept = useMutation(api.organization.membershipInvitation.accept)
    const [error, setError] = useState<unknown>(null)
    const hasFailed = error !== null

    useEffect(() => {
        if (hasFailed) {
            return
        }

        accept({ secret }).then(
            ({ organizationSlug }) => navigate(`/${organizationSlug}/events`),
            setError
        )
    }, [accept, hasFailed, navigate, secret])

    if (!hasFailed) {
        return pending
    }

    return (
        <InvitationCard logo={logo} title="Joining did not work">
            <Refusal error={error} />
            <Button onClick={() => setError(null)}>Try again</Button>
        </InvitationCard>
    )
}
