import { Text } from '@looney/ui/components/text'
import { ChartBarIcon } from '@phosphor-icons/react'
import { SessionBadge, useSessionState } from '../../../entities/session'
import { formatInstant } from '../../../shared/calendar'
import type { AppLink } from '../../../shared/navigation'
import type { SessionSummary } from '../model/sessions'

export function SessionRow({
    session,
    organizationSlug,
    Link,
    isEventShown = true,
}: {
    session: SessionSummary
    organizationSlug: string
    Link: AppLink
    /** Off where all rows are of the same event. */
    isEventShown?: boolean
}) {
    const state = useSessionState(session)
    const event = isEventShown && session.event?.title

    return (
        <li className="flex">
            <Link
                href={`/${organizationSlug}/events/sessions/${session._id}`}
                className="flex min-h-15 min-w-0 flex-1 pressable-row items-center gap-3 px-4 py-2.5"
            >
                <span className="min-w-0 flex-1 group-data-pending/link:animate-pulse">
                    <Text
                        as="span"
                        strong
                        className="block leading-snug break-words"
                    >
                        {session.title}
                    </Text>
                    <Text
                        as="span"
                        variant="support"
                        className="block break-words"
                    >
                        {formatInstant(session.startsAt)}
                        {event && event !== session.title && ` · ${event}`}
                    </Text>
                </span>
                {state !== 'ended' && <SessionBadge state={state} />}
            </Link>
            {state === 'ended' && (
                <Link
                    href={`/${organizationSlug}/events/sessions/${session._id}/insights`}
                    aria-label={`Insights of ${session.title}`}
                    className="flex w-14 shrink-0 pressable-row items-center justify-center border-l border-black/15"
                >
                    <ChartBarIcon
                        weight="bold"
                        className="size-5 group-data-pending/link:animate-pulse"
                    />
                </Link>
            )}
        </li>
    )
}
