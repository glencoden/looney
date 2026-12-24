import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { Card } from '@looney/ui/components/card'
import { Text } from '@looney/ui/components/text'
import { useAuthenticatedQuery } from '../../../shared/convex'
import { InvitationRow } from './InvitationRow'

export function PendingInvitations({
    organizationId,
}: {
    organizationId: Id<'organization'>
}) {
    const invitations = useAuthenticatedQuery(
        api.organization.membershipInvitation.listPending,
        { organizationId }
    )

    if (!invitations?.length) {
        return null
    }

    return (
        <section className="flex flex-col gap-3">
            <Text variant="heading">Invited</Text>
            <Card className="py-0">
                <ul className="divide-y divide-black/15">
                    {invitations.map((invitation) => (
                        <InvitationRow
                            key={invitation._id}
                            organizationId={organizationId}
                            invitation={invitation}
                        />
                    ))}
                </ul>
            </Card>
        </section>
    )
}
