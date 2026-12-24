'use client'

import { Badge } from '@looney/ui/components/badge'
import { Button, buttonVariants } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import { busy } from '@looney/ui/lib/busy'
import { cn } from '@looney/ui/lib/utils'
import {
    CalendarDotsIcon,
    MapPinIcon,
    MicrophoneStageIcon,
    PlusIcon,
} from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import { relativeDay, useToday } from '../../../shared/calendar'
import type { AppLink } from '../../../shared/navigation'
import { EmptyState, PageHeader } from '../../../shared/ui'
import {
    PAST_PAGE_SIZE,
    usePastEvents,
    useUpcomingEvents,
    type PastEvent,
    type UpcomingEvent,
} from '../model/events'
import { DateBlock } from './DateBlock'
import { EventsPending } from './EventsPending'
import { LineupSummary } from './LineupSummary'

/** What is coming, with the next event ahead of the others, then what was. */
export function Events({ Link }: { Link: AppLink }) {
    const { organization } = useMembership()
    const today = useToday()
    const upcoming = useUpcomingEvents(today)
    const past = usePastEvents(today)
    const base = `/${organization.slug}/events`
    const newEvent = (
        <Link
            href={`${base}/new`}
            className={buttonVariants({ variant: 'accent' })}
        >
            <PlusIcon weight="bold" />
            New event
        </Link>
    )

    const sessions = (
        <Link
            href={`${base}/sessions`}
            className={buttonVariants({ variant: 'outline' })}
        >
            <MicrophoneStageIcon weight="bold" />
            Sessions
        </Link>
    )

    if (!upcoming || past.status === 'LoadingFirstPage') {
        return (
            <>
                <PageHeader
                    title="Events"
                    actions={
                        <>
                            {sessions}
                            {newEvent}
                        </>
                    }
                />
                <EventsPending />
            </>
        )
    }

    const next = upcoming.find(({ isCancelled }) => !isCancelled)
    const others = upcoming.filter((event) => event !== next)

    return (
        <>
            <PageHeader
                title="Events"
                actions={
                    <>
                        {sessions}
                        {upcoming.length > 0 && newEvent}
                    </>
                }
            />
            <div className="flex flex-col gap-8">
                {upcoming.length === 0 && (
                    <EmptyState
                        icon={CalendarDotsIcon}
                        line={
                            past.results.length === 0
                                ? 'No events yet'
                                : 'No upcoming events'
                        }
                        action={newEvent}
                    />
                )}
                {next && (
                    <NextEvent
                        event={next}
                        today={today}
                        href={`${base}/${next._id}`}
                        Link={Link}
                    />
                )}
                {others.length > 0 && (
                    <EventRows title={next ? 'Later' : 'Upcoming'}>
                        {others.map((event) => (
                            <EventRow
                                key={event._id}
                                event={event}
                                today={today}
                                href={`${base}/${event._id}`}
                                Link={Link}
                            >
                                <LineupSummary event={event} />
                            </EventRow>
                        ))}
                    </EventRows>
                )}
                {past.results.length > 0 && (
                    <EventRows title="Past">
                        {past.results.map((event) => (
                            <EventRow
                                key={event._id}
                                event={event}
                                today={today}
                                href={`${base}/${event._id}`}
                                Link={Link}
                                isPast
                            />
                        ))}
                    </EventRows>
                )}
                {(past.status === 'CanLoadMore' ||
                    past.status === 'LoadingMore') && (
                    <Button
                        variant="outline"
                        className="self-start"
                        {...busy(past.status === 'LoadingMore')}
                        onClick={() => past.loadMore(PAST_PAGE_SIZE)}
                    >
                        Show more
                    </Button>
                )}
            </div>
        </>
    )
}

function Place({ location }: { location: string }) {
    return (
        <Text
            as="span"
            variant="support"
            className="flex items-start gap-1.5 font-medium"
        >
            <MapPinIcon
                aria-hidden
                weight="bold"
                className="mt-0.5 size-4 shrink-0"
            />
            <span className="min-w-0 break-words">{location}</span>
        </Text>
    )
}

function NextEvent({
    event,
    today,
    href,
    Link,
}: {
    event: UpcomingEvent
    today: string
    href: string
    Link: AppLink
}) {
    return (
        <section aria-label="Next event">
            <Link
                href={href}
                className="surface-paper block touch-manipulation border-2 border-black bg-white shadow-brutal-lg outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-black active:translate-x-1 active:translate-y-1 active:shadow-brutal"
            >
                <Text
                    as="span"
                    strong
                    className="block border-b-2 border-black bg-secondary px-4 py-1.5 text-secondary-foreground"
                >
                    {relativeDay(event.date, today)}
                </Text>
                <span className="flex items-start gap-4 p-4 group-data-pending/link:animate-pulse lg:gap-6 lg:p-6">
                    <DateBlock date={event.date} today={today} isLarge />
                    <span className="flex min-w-0 flex-1 flex-col gap-x-8 gap-y-3 md:flex-row md:justify-between">
                        <span className="flex min-w-0 flex-col gap-1.5">
                            <Text
                                as="h2"
                                variant="title"
                                className="break-words"
                            >
                                {event.title}
                            </Text>
                            {event.location && (
                                <Place location={event.location} />
                            )}
                        </span>
                        <span className="min-w-0 md:w-72 md:shrink-0 md:pt-1">
                            <LineupSummary event={event} />
                        </span>
                    </span>
                </span>
            </Link>
        </section>
    )
}

function EventRows({
    title,
    children,
}: {
    title: string
    children: ReactNode
}) {
    return (
        <section>
            <Text variant="heading" className="mb-3">
                {title}
            </Text>
            <ul className="divide-y divide-black/15 paper-sheet">{children}</ul>
        </section>
    )
}

function EventRow({
    event: { title, date, location, isCancelled },
    today,
    href,
    Link,
    isPast = false,
    children,
}: {
    event: PastEvent
    today: string
    href: string
    Link: AppLink
    isPast?: boolean
    children?: ReactNode
}) {
    return (
        <li>
            <Link
                href={href}
                className="flex pressable-row items-start gap-3 p-3 lg:gap-5"
            >
                <DateBlock
                    date={date}
                    today={today}
                    isMuted={isPast || isCancelled}
                />
                <span className="flex min-w-0 flex-1 flex-col gap-x-8 gap-y-2 self-center group-data-pending/link:animate-pulse md:flex-row md:items-center md:justify-between">
                    <span className="flex min-w-0 flex-col gap-0.5">
                        <Text
                            as="span"
                            strong
                            className={cn(
                                'leading-snug break-words',
                                isCancelled && 'line-through'
                            )}
                        >
                            {title}
                        </Text>
                        {location && <Place location={location} />}
                    </span>
                    {(isCancelled || children) && (
                        <span className="min-w-0 md:w-72 md:shrink-0">
                            {isCancelled ? (
                                <Badge variant="destructive">Cancelled</Badge>
                            ) : (
                                children
                            )}
                        </span>
                    )}
                </span>
            </Link>
        </li>
    )
}
