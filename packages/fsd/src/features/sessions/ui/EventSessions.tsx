'use client'

import { buttonVariants } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import { PlusIcon } from '@phosphor-icons/react'
import { useMembership } from '../../../entities/membership'
import type { AppLink } from '../../../shared/navigation'
import { RowsPending } from '../../../shared/ui'
import { useEventSessions } from '../model/sessions'
import { SessionRow } from './SessionRow'

/** The sessions of one event, on its page. */
export function EventSessions({
    eventId,
    Link,
}: {
    eventId: string
    Link: AppLink
}) {
    const { organization } = useMembership()
    const sessions = useEventSessions(eventId)

    return (
        <section>
            <Text variant="heading" className="mb-3">
                Sessions
            </Text>
            <div className="paper-sheet">
                {!sessions && <RowsPending count={1} />}
                {sessions && sessions.length > 0 && (
                    <ul className="divide-y divide-black/15 border-b-2 border-black">
                        {sessions.map((session) => (
                            <SessionRow
                                key={session._id}
                                session={session}
                                organizationSlug={organization.slug}
                                Link={Link}
                                isEventShown={false}
                            />
                        ))}
                    </ul>
                )}
                {sessions && (
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-muted p-3">
                        <Text variant="support" strong>
                            {sessions.length === 0 && 'No sessions yet'}
                        </Text>
                        <Link
                            href={`/${organization.slug}/events/sessions/new?event=${eventId}`}
                            className={buttonVariants({ variant: 'outline' })}
                        >
                            <PlusIcon weight="bold" />
                            New session
                        </Link>
                    </div>
                )}
            </div>
        </section>
    )
}
