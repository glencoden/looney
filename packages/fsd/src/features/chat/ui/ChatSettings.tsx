'use client'

import { buttonVariants } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import { ChatCircleTextIcon } from '@phosphor-icons/react'
import { useMembership } from '../../../entities/membership'
import type { AppLink } from '../../../shared/navigation'
import { BotMode } from './BotMode'
import { ChatGroups } from './ChatGroups'
import { IngestSecrets } from './IngestSecrets'

/** A section of the settings, for admins. */
export function ChatSettings({ Link }: { Link: AppLink }) {
    const { organization, role } = useMembership()

    if (role !== 'admin') {
        return null
    }

    const { _id: organizationId, slug } = organization

    return (
        <section className="flex flex-col gap-3">
            <Text variant="heading">Chat</Text>
            <BotMode organizationId={organizationId} />
            <Link
                href={`/${slug}/chat`}
                className={cn(
                    buttonVariants({ variant: 'outline' }),
                    'my-1 self-start'
                )}
            >
                <ChatCircleTextIcon weight="bold" />
                Chat activity
            </Link>
            <ChatGroups organizationId={organizationId} />
            <IngestSecrets organizationId={organizationId} />
        </section>
    )
}
