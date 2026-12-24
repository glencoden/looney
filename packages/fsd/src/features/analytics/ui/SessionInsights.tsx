'use client'

import { averageWaitMs, signUpsIn } from '@looney/domain/analytics'
import { Badge } from '@looney/ui/components/badge'
import { buttonVariants } from '@looney/ui/components/button'
import { Skeleton } from '@looney/ui/components/skeleton'
import { Text } from '@looney/ui/components/text'
import { ChartBarIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import { SongLabel } from '../../../entities/song'
import { formatInstant } from '../../../shared/calendar'
import type { AppLink } from '../../../shared/navigation'
import { BackLink, EmptyState, PageHeader } from '../../../shared/ui'
import { courseOf } from '../lib/course'
import { countLabel, minutesLabel } from '../lib/figures'
import { timeOfDay } from '../lib/time-of-day'
import { useSessionInsights, type SessionTold } from '../model/analytics'
import { CourseChart } from './CourseChart'
import { Numbers, type Figure } from './Numbers'
import { Outcomes } from './Outcomes'

/** One session that has ended. */
export function SessionInsights({
    sessionId,
    Link,
    missing,
}: {
    /** As the address carries it. */
    sessionId: string
    Link: AppLink
    /** Shown for an address that names no session, or an open one. */
    missing: ReactNode
}) {
    const { organization } = useMembership()
    const session = useSessionInsights(sessionId)
    const href = `/${organization.slug}/events/sessions/${sessionId}`

    if (session === null) {
        return missing
    }

    return (
        <article>
            <BackLink href={href} label="Session" Link={Link} />
            {session ? (
                <Told session={session} href={href} Link={Link} />
            ) : (
                <Pending />
            )}
        </article>
    )
}

function Told({
    session,
    href,
    Link,
}: {
    session: SessionTold
    href: string
    Link: AppLink
}) {
    const { title, startsAt, lips, called, feedback, signUpTimes } = session
    const course = courseOf(
        signUpTimes,
        called.flatMap(({ liveAt }) => liveAt ?? [])
    )
    const figures = figuresOf(session)
    const header = (
        <PageHeader
            title={title}
            actions={<Text variant="support">{formatInstant(startsAt)}</Text>}
        />
    )

    if (signUpsIn(lips) + lips.withdrawn + feedback.length === 0) {
        return (
            <>
                {header}
                <EmptyState
                    icon={ChartBarIcon}
                    line="Nobody signed up"
                    action={
                        <Link
                            href={href}
                            className={buttonVariants({ variant: 'accent' })}
                        >
                            Session
                        </Link>
                    }
                />
            </>
        )
    }

    return (
        <>
            {header}
            <div className="grid items-start gap-6 lg:grid-cols-2">
                <div className="flex min-w-0 flex-col gap-6">
                    <Outcomes lips={lips} />
                    {figures.length > 0 && <Numbers figures={figures} />}
                    {course && <CourseChart course={course} />}
                    {feedback.length > 0 && <Feedback feedback={feedback} />}
                </div>
                {called.length > 0 && <Called called={called} />}
            </div>
        </>
    )
}

function figuresOf({ waits, guests }: SessionTold): Figure[] {
    const averageWait = averageWaitMs(waits)

    return [
        ...(guests
            ? [
                  { label: 'Guests', value: countLabel(guests.joined) },
                  { label: 'Signed up', value: countLabel(guests.signedUp) },
              ]
            : []),
        ...(averageWait === null
            ? []
            : [
                  { label: 'Average wait', value: minutesLabel(averageWait) },
                  {
                      label: 'Longest wait',
                      value: minutesLabel(waits.longestMs),
                  },
              ]),
    ]
}

function Called({ called }: { called: SessionTold['called'] }) {
    const isTimed = called.some(({ liveAt }) => liveAt !== null)

    return (
        <section className="min-w-0 paper-sheet">
            <header className="flex flex-wrap items-baseline justify-between gap-x-4 border-b-2 border-black px-4 py-3">
                <Text variant="heading">Called</Text>
                {!isTimed && (
                    <Text variant="meta" muted>
                        By sign-up, calls were not timed
                    </Text>
                )}
            </header>
            <ol className="divide-y divide-black/15">
                {called.map(
                    ({ _id, song, singerName, isNoShow, liveAt, waitMs }) => (
                        <li key={_id} className="flex gap-3 px-4 py-2.5">
                            {isTimed && (
                                <Text
                                    as="span"
                                    variant="meta"
                                    muted
                                    numeric
                                    className="w-9 shrink-0"
                                >
                                    {liveAt === null ? '–' : timeOfDay(liveAt)}
                                </Text>
                            )}
                            <div className="min-w-0 flex-1">
                                <SongLabel song={song} />
                                <Text
                                    variant="support"
                                    muted
                                    className="break-words"
                                >
                                    {singerName}
                                </Text>
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-1">
                                {waitMs !== null && (
                                    <Text variant="meta" muted>
                                        Waited {minutesLabel(waitMs)}
                                    </Text>
                                )}
                                {isNoShow && (
                                    <Badge className="bg-pink-300 text-black">
                                        No-show
                                    </Badge>
                                )}
                            </div>
                        </li>
                    )
                )}
            </ol>
        </section>
    )
}

function Feedback({ feedback }: { feedback: SessionTold['feedback'] }) {
    return (
        <section className="paper-sheet">
            <header className="border-b-2 border-black px-4 py-3">
                <Text variant="heading">Feedback</Text>
            </header>
            <ul className="divide-y divide-black/15">
                {feedback.map(({ guestId, text }) => (
                    <li key={guestId} className="px-4 py-3">
                        <Text className="break-words whitespace-pre-line">
                            {text}
                        </Text>
                    </li>
                ))}
            </ul>
        </section>
    )
}

function Pending() {
    return (
        <div aria-busy>
            <div className="mb-5 flex h-11 items-center lg:mb-6">
                <Skeleton className="h-7 w-56" />
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
                <div className="flex flex-col gap-6">
                    <Skeleton className="h-24" />
                    <Skeleton className="h-20" />
                    <Skeleton className="h-72" />
                </div>
                <Skeleton className="h-100" />
            </div>
        </div>
    )
}
