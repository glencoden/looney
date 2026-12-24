'use client'

import { api } from '@looney/api/convex'
import type { LipStatus } from '@looney/domain/karaoke'
import { Button, buttonVariants } from '@looney/ui/components/button'
import { Card } from '@looney/ui/components/card'
import { Text } from '@looney/ui/components/text'
import {
    CaretRightIcon,
    ChartBarIcon,
    KanbanIcon,
    StopIcon,
    TrashIcon,
} from '@phosphor-icons/react'
import { useMutation } from 'convex/react'
import { useState, type ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import { SessionBadge, useSessionState } from '../../../entities/session'
import { formatInstant } from '../../../shared/calendar'
import { useRemoval } from '../../../shared/convex'
import type { AppLink } from '../../../shared/navigation'
import { BackLink, ConfirmDialog } from '../../../shared/ui'
import { useSession, type SessionDetails } from '../model/sessions'
import { JoinCard } from './JoinCard'
import { SessionPending } from './SessionPending'

export function SessionDetail({
    sessionId,
    singUrl,
    Link,
    missing,
    onDeleted,
}: {
    /** As the address carries it. */
    sessionId: string
    /** Origin of the sing app, where the join link leads. */
    singUrl: string
    Link: AppLink
    /** Shown for an address that names no session. */
    missing: ReactNode
    onDeleted: () => void
}) {
    const { organization } = useMembership()
    const session = useSession(sessionId)
    const { isRemoved, remove } = useRemoval(onDeleted)

    if (session === null && !isRemoved) {
        return missing
    }

    if (!session) {
        return <SessionPending />
    }

    return (
        <article>
            <BackLink
                href={`/${organization.slug}/events/sessions`}
                label="Sessions"
                Link={Link}
            />
            <LoadedSession
                session={session}
                singUrl={singUrl}
                Link={Link}
                remove={remove}
            />
        </article>
    )
}

function LoadedSession({
    session,
    singUrl,
    Link,
    remove,
}: {
    session: SessionDetails
    singUrl: string
    Link: AppLink
    remove: (act: () => Promise<unknown>) => Promise<void>
}) {
    const { organization } = useMembership()
    const state = useSessionState(session)
    const end = useMutation(api.karaoke.session.end)
    const deleteSession = useMutation(api.karaoke.session.remove)
    const [isConfirming, setIsConfirming] = useState(false)
    // Kept while the dialog closes, when the session may have moved on.
    const [act, setAct] = useState<'end' | 'delete'>('end')
    const ids = { organizationId: organization._id, sessionId: session._id }
    const queued = session.lipCounts.waiting + session.lipCounts['up-next']

    function confirm(next: 'end' | 'delete') {
        setAct(next)
        setIsConfirming(true)
    }

    return (
        <>
            <header className="mb-6 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
                <div className="flex min-w-0 flex-col gap-2">
                    <Text variant="title" className="break-words">
                        {session.title}
                    </Text>
                    <SessionBadge state={state} />
                </div>
                {state === 'ended' && (
                    <Link
                        href={`/${organization.slug}/events/sessions/${session._id}/insights`}
                        className={buttonVariants({ variant: 'accent' })}
                    >
                        <ChartBarIcon weight="bold" />
                        Insights
                    </Link>
                )}
                {state !== 'ended' && (
                    <div className="flex flex-wrap gap-3">
                        <Link
                            href={`/${organization.slug}/events/sessions/${session._id}/board`}
                            className={buttonVariants({ variant: 'accent' })}
                        >
                            <KanbanIcon weight="bold" />
                            Open board
                        </Link>
                        {state === 'running' ? (
                            <Button
                                variant="outline"
                                onClick={() => confirm('end')}
                            >
                                <StopIcon weight="fill" />
                                End session
                            </Button>
                        ) : (
                            <Button
                                variant="outline"
                                onClick={() => confirm('delete')}
                            >
                                <TrashIcon weight="bold" />
                                Delete
                            </Button>
                        )}
                    </div>
                )}
            </header>
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
                {state !== 'ended' && (
                    <div className="w-full max-w-md lg:w-96 lg:shrink-0">
                        <JoinCard
                            title={session.title}
                            url={
                                new URL(`/j/${session.joinCode}`, singUrl).href
                            }
                        />
                    </div>
                )}
                <div className="flex min-w-0 flex-1 flex-col gap-6">
                    <LipCounts counts={session.lipCounts} />
                    <Facts session={session} Link={Link} />
                </div>
            </div>
            <ConfirmDialog
                open={isConfirming}
                onOpenChange={setIsConfirming}
                title={
                    act === 'end'
                        ? `End ${session.title}?`
                        : `Delete ${session.title}?`
                }
                consequence={
                    act === 'delete'
                        ? 'Its join link stops working.'
                        : queued > 0
                          ? `${queued} in the queue will not be called.`
                          : undefined
                }
                confirmLabel={act === 'end' ? 'End session' : 'Delete'}
                onConfirm={() =>
                    act === 'end' ? end(ids) : remove(() => deleteSession(ids))
                }
            />
        </>
    )
}

const COUNTED: [LipStatus, string][] = [
    ['waiting', 'Waiting'],
    ['up-next', 'Up next'],
    ['sung', 'Sung'],
    ['no-show', 'No-show'],
]

function LipCounts({ counts }: { counts: SessionDetails['lipCounts'] }) {
    return (
        <Card className="grid grid-cols-4 gap-0 divide-x-2 divide-black py-0">
            {COUNTED.map(([status, label]) => (
                <div
                    key={status}
                    className="flex min-w-0 flex-col items-center gap-0.5 px-1 py-3"
                >
                    <Text as="span" variant="title" numeric>
                        {counts[status]}
                    </Text>
                    <Text as="span" variant="meta" className="text-center">
                        {label}
                    </Text>
                </div>
            ))}
        </Card>
    )
}

function Facts({ session, Link }: { session: SessionDetails; Link: AppLink }) {
    const { organization, role } = useMembership()

    return (
        <Card className="gap-0 divide-y-2 divide-black py-0">
            <dl className="divide-y divide-black/15">
                <Fact label="Start">{formatInstant(session.startsAt)}</Fact>
                {session.endedAt !== null && (
                    <Fact label="End">{formatInstant(session.endedAt)}</Fact>
                )}
                {session.setlistTitle !== null && (
                    <Fact label="Setlist">{session.setlistTitle}</Fact>
                )}
                {session.event && (
                    <Fact label="Event">
                        <Link
                            href={`/${organization.slug}/events/${session.event._id}`}
                            className="touch-manipulation py-3 underline decoration-2 underline-offset-4 outline-none hover:decoration-4 focus-visible:ring-2 focus-visible:ring-ring active:bg-yellow-300"
                        >
                            {session.event.title}
                        </Link>
                    </Fact>
                )}
                {session.hideFavorites && (
                    <Fact label="Favourites">Hidden from guests</Fact>
                )}
            </dl>
            {role === 'admin' && (
                <Link
                    href={`/${organization.slug}/events/sessions/${session._id}/diagnostics`}
                    className="flex min-h-12 pressable-row items-center justify-between gap-3 px-4 text-base font-semibold"
                >
                    Stage diagnostics
                    <CaretRightIcon weight="bold" />
                </Link>
            )}
        </Card>
    )
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="px-4 py-2.5">
            <Text as="dt" variant="meta" muted>
                {label}
            </Text>
            <dd className="text-base leading-snug font-medium break-words">
                {children}
            </dd>
        </div>
    )
}
