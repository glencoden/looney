'use client'

import {
    averageWaitMs,
    callsIn,
    shareOf,
    signUpsIn,
} from '@looney/domain/analytics'
import { buttonVariants, Button } from '@looney/ui/components/button'
import { Skeleton } from '@looney/ui/components/skeleton'
import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import { ChartBarIcon } from '@phosphor-icons/react'
import { useMembership } from '../../../entities/membership'
import type { AppLink } from '../../../shared/navigation'
import { EmptyState, PageHeader } from '../../../shared/ui'
import { countLabel, minutesLabel, percentLabel } from '../lib/figures'
import { parseView, searchOf, type AnalyticsView } from '../lib/view'
import { useOverview, type Overview } from '../model/analytics'
import { BusiestSessions } from './BusiestSessions'
import { Numbers, type Figure } from './Numbers'
import { PeriodFilter } from './PeriodFilter'
import { Ranking } from './Ranking'
import { SignUpsOverTime } from './SignUpsOverTime'

/** The sessions of a period taken together. */
export function Analytics({
    search,
    onSearch,
    Link,
}: {
    /** The query of the address, which holds the period and the ranking. */
    search: string
    onSearch: (search: string) => void
    Link: AppLink
}) {
    const { organization } = useMembership()
    const view = parseView(search)
    const { overview, isStale } = useOverview(view)
    const change = (next: Partial<AnalyticsView>) =>
        onSearch(searchOf({ ...view, ...next }))
    const isAllTime = view.from === null && view.to === null

    if (overview?.sessions === 0 && isAllTime && !isStale) {
        return (
            <>
                <PageHeader title="Analytics" />
                <EmptyState
                    icon={ChartBarIcon}
                    line="No session has ended yet"
                    action={
                        <Link
                            href={`/${organization.slug}/events/sessions`}
                            className={buttonVariants({ variant: 'accent' })}
                        >
                            Sessions
                        </Link>
                    }
                />
            </>
        )
    }

    return (
        <>
            <PageHeader title="Analytics" />
            <div className="flex flex-col gap-6">
                <PeriodFilter period={view} onChange={change} />
                {!overview ? (
                    <Pending />
                ) : overview.sessions === 0 ? (
                    <div className={cn(isStale && 'opacity-60')}>
                        <EmptyState
                            icon={ChartBarIcon}
                            line="No session in this period"
                            action={
                                <Button
                                    variant="accent"
                                    onClick={() =>
                                        change({ from: null, to: null })
                                    }
                                >
                                    All time
                                </Button>
                            }
                        />
                    </div>
                ) : (
                    <div
                        aria-busy={isStale}
                        className={cn(
                            'flex flex-col gap-6 transition-opacity',
                            isStale && 'opacity-60'
                        )}
                    >
                        {overview.hasMore && (
                            <Text variant="support" strong>
                                Only the latest{' '}
                                {countLabel(
                                    overview.sessions +
                                        overview.sessionsWithoutSignUps
                                )}{' '}
                                sessions of this period
                            </Text>
                        )}
                        <Numbers figures={figuresOf(overview)} />
                        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
                            <Ranking
                                overview={overview}
                                view={view}
                                onChange={change}
                                Link={Link}
                            />
                            <div className="grid min-w-0 items-start gap-6 max-xl:order-first md:max-xl:grid-cols-2">
                                <SignUpsOverTime
                                    signUpsByHalfHour={
                                        overview.signUpsByHalfHour
                                    }
                                    sessions={overview.sessions}
                                />
                                <BusiestSessions
                                    perSession={overview.perSession}
                                    Link={Link}
                                />
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    )
}

function figuresOf({
    sessions,
    sessionsWithoutSignUps,
    lips,
    waits,
    guests,
}: Overview): Figure[] {
    const signUps = signUpsIn(lips)
    const calls = callsIn(lips)
    const averageWait = averageWaitMs(waits)

    return [
        {
            label: 'Sessions',
            value: countLabel(sessions),
            notes:
                sessionsWithoutSignUps > 0
                    ? [`${sessionsWithoutSignUps} more without sign-ups`]
                    : [],
        },
        {
            label: 'Sign-ups',
            value: countLabel(signUps),
            notes:
                lips.withdrawn > 0
                    ? [`${countLabel(lips.withdrawn)} withdrawn, not counted`]
                    : [],
        },
        {
            label: 'Called',
            value: percentLabel(shareOf(calls, signUps)),
            notes: [`${countLabel(calls)} of ${countLabel(signUps)}`],
        },
        {
            label: 'No-shows',
            value: percentLabel(shareOf(lips.noShow, calls)),
            notes: [
                `${countLabel(lips.noShow)} of ${countLabel(calls)} called`,
            ],
        },
        ...(averageWait === null
            ? []
            : [
                  {
                      label: 'Average wait',
                      value: minutesLabel(averageWait),
                      notes: [
                          `Longest ${minutesLabel(waits.longestMs)}`,
                          ...(waits.count < calls
                              ? [`${countLabel(waits.count)} calls timed`]
                              : []),
                      ],
                  },
              ]),
        ...(guests
            ? [
                  {
                      label: 'Guests per session',
                      value: countLabel(
                          Math.round(guests.joined / guests.sessions)
                      ),
                      notes: [
                          `${percentLabel(shareOf(guests.signedUp, guests.joined))} signed up`,
                          ...(guests.sessions < sessions
                              ? [`${guests.sessions} sessions counted`]
                              : []),
                      ],
                  },
              ]
            : []),
    ]
}

function Pending() {
    return (
        <div aria-busy className="flex flex-col gap-6">
            <Skeleton className="h-64 lg:h-28" />
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
                <Skeleton className="h-100" />
                <Skeleton className="h-80 max-xl:order-first" />
            </div>
        </div>
    )
}
