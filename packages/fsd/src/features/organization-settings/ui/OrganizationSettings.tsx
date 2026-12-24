'use client'

import type { ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import { PageHeader } from '../../../shared/ui'
import { LegacyJoinSecretForm } from './LegacyJoinSecretForm'
import { OrganizationNameForm } from './OrganizationNameForm'
import { SlotDefinitions } from './SlotDefinitions'

export function OrganizationSettings({
    missing,
}: {
    /** Shown to a member who is not an admin. */
    missing: ReactNode
}) {
    const { organization, role } = useMembership()

    if (role !== 'admin') {
        return missing
    }

    return (
        <div className="max-w-2xl">
            <PageHeader title="Settings" />
            <div className="flex flex-col gap-8">
                <OrganizationNameForm
                    key={organization._id}
                    organization={organization}
                />
                <SlotDefinitions organizationId={organization._id} />
                <LegacyJoinSecretForm
                    key={`join-${organization._id}`}
                    organizationId={organization._id}
                />
            </div>
        </div>
    )
}
