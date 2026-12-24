'use client'

import { buttonVariants } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import { MicrophoneStageIcon, PlusIcon } from '@phosphor-icons/react'
import { useMembership } from '../../../entities/membership'
import type { AppLink } from '../../../shared/navigation'
import {
    BackLink,
    EmptyState,
    PageHeader,
    RowsPending,
    ShowMore,
} from '../../../shared/ui'
import {
    PAST_PAGE_SIZE,
    useOpenSessions,
    usePastSessions,
    type SessionSummary,
} from '../model/sessions'
import { SessionRow } from './SessionRow'

export function Sessions({ Link }: { Link: AppLink }) {
    const { organization } = useMembership()
    const open = useOpenSessions()
    const past = usePastSessions()
    const events = `/${organization.slug}/events`
    const isLoaded = open && past.status !== 'LoadingFirstPage'
    const newSession = (
        <Link
            href={`${events}/sessions/new`}
            className={buttonVariants({ variant: 'accent' })}
        >
            <PlusIcon weight="bold" />
            New session
        </Link>
    )

    function rows(title: string, sessions: SessionSummary[]) {
        return (
            sessions.length > 0 && (
                <section>
                    <Text variant="heading" className="mb-3">
                        {title}
                    </Text>
                    <ul className="divide-y divide-black/15 paper-sheet">
                        {sessions.map((session) => (
                            <SessionRow
                                key={session._id}
                                session={session}
                                organizationSlug={organization.slug}
                                Link={Link}
                            />
                        ))}
                    </ul>
                </section>
            )
        )
    }

    return (
        <>
            <BackLink href={events} label="Events" Link={Link} />
            <PageHeader
                title="Sessions"
                actions={(!isLoaded || open.length > 0) && newSession}
            />
            {isLoaded ? (
                <div className="flex flex-col gap-8">
                    {open.length === 0 && (
                        <EmptyState
                            icon={MicrophoneStageIcon}
                            line={
                                past.results.length === 0
                                    ? 'No sessions yet'
                                    : 'No open session'
                            }
                            action={newSession}
                        />
                    )}
                    {rows('Open', open)}
                    {rows('Past', past.results)}
                    <ShowMore
                        status={past.status}
                        onLoadMore={() => past.loadMore(PAST_PAGE_SIZE)}
                    />
                </div>
            ) : (
                <div className="paper-sheet">
                    <RowsPending />
                </div>
            )}
        </>
    )
}
