'use client'

import { userLabel } from '@looney/domain/identity'
import { buttonVariants } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import {
    ChatCircleTextIcon,
    ClockCounterClockwiseIcon,
    GearSixIcon,
    RobotIcon,
    type Icon,
} from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { EventChange } from '../../../entities/event-change'
import { useMembership } from '../../../entities/membership'
import { formatInstant } from '../../../shared/calendar'
import type { AppLink } from '../../../shared/navigation'
import {
    BackLink,
    EmptyState,
    PageHeader,
    RowsPending,
    ShowMore,
    UserAvatar,
} from '../../../shared/ui'
import { useEvent } from '../model/events'
import { groupBySitting, type HistoryEntry } from '../lib/sitting'
import { HISTORY_PAGE_SIZE, useEventHistory } from '../model/history'

/** Who changed an event, when, and what it said before. */
export function EventHistory({
    eventId,
    Link,
    missing,
}: {
    /** As the address carries it. */
    eventId: string
    Link: AppLink
    /** Shown for an address that names no event. */
    missing: ReactNode
}) {
    const { organization } = useMembership()
    const event = useEvent(eventId)
    const { results, status, loadMore } = useEventHistory(eventId)

    if (event === null) {
        return missing
    }

    return (
        <article className="max-w-3xl">
            <BackLink
                href={`/${organization.slug}/events/${eventId}`}
                label={event?.title ?? 'Event'}
                Link={Link}
            />
            <PageHeader title="History" />
            <div className="flex flex-col gap-5">
                {status === 'LoadingFirstPage' ? (
                    <div className="paper-sheet">
                        <RowsPending />
                    </div>
                ) : results.length === 0 ? (
                    <EmptyState
                        icon={ClockCounterClockwiseIcon}
                        line="Nothing recorded yet"
                    />
                ) : (
                    <ol className="divide-y-2 divide-black paper-sheet">
                        {groupBySitting(results).map((entries) => (
                            <Sitting
                                key={entries[0]!._id}
                                entries={entries}
                                Link={Link}
                            />
                        ))}
                    </ol>
                )}
                <ShowMore
                    status={status}
                    onLoadMore={() => loadMore(HISTORY_PAGE_SIZE)}
                />
            </div>
        </article>
    )
}

function Sitting({
    entries,
    Link,
}: {
    entries: HistoryEntry[]
    Link: AppLink
}) {
    const { organization, role } = useMembership()
    const { actor, at } = entries[0]!

    return (
        <li className="flex flex-col gap-3 px-4 py-3.5 lg:px-5">
            <div className="flex items-center gap-3">
                <ActorSign actor={actor} />
                <div className="min-w-0 flex-1">
                    <Text variant="support" strong className="break-words">
                        {nameOf(actor)}
                    </Text>
                    <Text variant="meta" muted>
                        <time dateTime={new Date(at).toISOString()}>
                            {formatInstant(at)}
                        </time>
                    </Text>
                </div>
                {actor.kind === 'bot' && role === 'admin' && (
                    <Link
                        href={`/${organization.slug}/chat/${actor.botTurnId}`}
                        className={buttonVariants({ variant: 'outline' })}
                    >
                        <ChatCircleTextIcon weight="bold" />
                        Messages
                    </Link>
                )}
            </div>
            {actor.kind === 'bot' && (
                <Text variant="support" className="italic">
                    {actor.reason}
                </Text>
            )}
            <ul className="flex flex-col gap-2.5">
                {entries.map(({ _id, change }) => (
                    <li key={_id}>
                        <EventChange change={change} />
                    </li>
                ))}
            </ul>
        </li>
    )
}

type Actor = HistoryEntry['actor']

function nameOf(actor: Actor): string {
    switch (actor.kind) {
        case 'member':
            return actor.person
                ? userLabel(actor.person)
                : 'Someone who is gone'
        case 'bot':
            return 'Bot'
        case 'system':
            return actor.reason === 'baseline'
                ? 'Before the history began'
                : 'System'
    }
}

function ActorSign({ actor }: { actor: Actor }) {
    if (actor.kind === 'member') {
        return <UserAvatar user={actor.person ?? { name: '?', email: '' }} />
    }

    const Sign: Icon = actor.kind === 'bot' ? RobotIcon : GearSixIcon

    return (
        <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center border-2 border-black bg-accent text-black"
        >
            <Sign weight="bold" className="size-5" />
        </span>
    )
}
