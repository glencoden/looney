'use client'

import { Text } from '@looney/ui/components/text'
import type { ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import { PageHeader } from '../../../shared/ui'
import { LegacyJoinSecretForm } from './LegacyJoinSecretForm'
import { OrganizationNameForm } from './OrganizationNameForm'
import { SlotDefinitions } from './SlotDefinitions'
import { StageKeys } from './StageKeys'
import { StageApp } from './StageApp'

export function OrganizationSettings({
    missing,
    stageAppUrl,
    children,
}: {
    /** Shown to a member who is not an admin. */
    missing: ReactNode
    /** Where the built stage app can be downloaded, if anywhere. */
    stageAppUrl: string | null
    /** The sections other features add. */
    children?: ReactNode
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
                <section className="flex flex-col gap-3">
                    <Text variant="heading">Stage</Text>
                    <StageKeys organizationId={organization._id} />
                    <StageApp url={stageAppUrl} />
                </section>
                {children}
            </div>
        </div>
    )
}
