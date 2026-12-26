'use client'

import { api } from '@looney/api/convex'
import { userLabel } from '@looney/domain/identity'
import { Card } from '@looney/ui/components/card'
import type { ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import { useAuthenticatedQuery } from '../../../shared/convex'
import { PageHeader } from '../../../shared/ui'
import { InviteMember } from './InviteMember'
import { MemberRow } from './MemberRow'
import { MembersPending } from './MembersPending'
import { PendingInvitations } from './PendingInvitations'

export function OrganizationMembers({
    children,
}: {
    /** The sections other features add. */
    children?: ReactNode
}) {
    const { organization, role } = useMembership()
    const members = useAuthenticatedQuery(api.organization.membership.list, {
        organizationId: organization._id,
    })
    const byLabel =
        members &&
        [...members].sort((a, b) =>
            userLabel(a.user).localeCompare(userLabel(b.user))
        )
    const isAdmin = role === 'admin'

    return (
        <div className="max-w-2xl">
            <PageHeader
                title="Members"
                actions={
                    isAdmin && (
                        <InviteMember organizationId={organization._id} />
                    )
                }
            />
            <div className="flex flex-col gap-8">
                {byLabel ? (
                    <Card className="py-0">
                        <ul className="divide-y divide-black/15">
                            {byLabel.map((member) => (
                                <MemberRow
                                    key={member.user._id}
                                    member={member}
                                />
                            ))}
                        </ul>
                    </Card>
                ) : (
                    <MembersPending />
                )}
                {isAdmin && (
                    <PendingInvitations organizationId={organization._id} />
                )}
                {children}
            </div>
        </div>
    )
}
