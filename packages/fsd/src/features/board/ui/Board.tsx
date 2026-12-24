'use client'

import { api } from '@looney/api/convex'
import { Skeleton } from '@looney/ui/components/skeleton'
import { Text } from '@looney/ui/components/text'
import type { FunctionReturnType } from 'convex/server'
import type { ReactNode } from 'react'
import {
    useMembershipIfLoaded,
    type Membership,
} from '../../../entities/membership'
import { SessionBadge, useSessionState } from '../../../entities/session'
import { useAuthenticatedQuery } from '../../../shared/convex'
import { FullScreenFrame } from '../../../shared/ui'

type BoardContent = NonNullable<
    FunctionReturnType<typeof api.karaoke.board.read>
>
type Lip = BoardContent['waiting'][number]

type Shared = {
    /** As the address carries it. */
    sessionId: string
    /** Shown for an address that names no session. */
    missing: ReactNode
    onClose: () => void
}

/** Stands outside the shell, and so waits for the membership itself. */
export function Board(props: Shared) {
    const membership = useMembershipIfLoaded()

    return membership ? (
        <BoardOfSession organization={membership.organization} {...props} />
    ) : (
        <BoardPending onClose={props.onClose} />
    )
}

function BoardPending({ onClose }: Pick<Shared, 'onClose'>) {
    return (
        <FullScreenFrame title="" onClose={onClose}>
            <div aria-busy className="grid gap-8 md:grid-cols-2">
                <Skeleton className="h-60" />
                <Skeleton className="h-96" />
            </div>
        </FullScreenFrame>
    )
}

function BoardOfSession({
    organization,
    sessionId,
    missing,
    onClose,
}: Shared & { organization: Membership['organization'] }) {
    const board = useAuthenticatedQuery(api.karaoke.board.read, {
        organizationId: organization._id,
        sessionId,
    })

    if (board === null) {
        return missing
    }

    return board ? (
        <LoadedBoard board={board} onClose={onClose} />
    ) : (
        <BoardPending onClose={onClose} />
    )
}

function LoadedBoard({
    board: { session, live, upNext, waiting },
    onClose,
}: {
    board: BoardContent
    onClose: () => void
}) {
    return (
        <FullScreenFrame
            title={session.title}
            controls={<SessionBadge state={useSessionState(session)} />}
            onClose={onClose}
        >
            <div className="grid gap-8 md:grid-cols-2">
                <div className="flex min-w-0 flex-col gap-8">
                    <Lips title="Live" lips={live ? [live] : []} />
                    <Lips title="Up next" lips={upNext} />
                </div>
                <Lips title="Waiting" lips={waiting} />
            </div>
        </FullScreenFrame>
    )
}

function Lips({ title, lips }: { title: string; lips: Lip[] }) {
    return (
        <section className="min-w-0">
            <div className="mb-3 flex items-baseline justify-between gap-3">
                <Text variant="heading">{title}</Text>
                <Text variant="support" strong numeric>
                    {lips.length}
                </Text>
            </div>
            {lips.length > 0 && (
                <ol className="divide-y divide-black/15 paper-sheet">
                    {lips.map(({ _id, singerName, song }) => (
                        <li key={_id} className="px-4 py-2.5">
                            <Text strong className="leading-snug break-words">
                                {singerName}
                            </Text>
                            <Text variant="support" className="break-words">
                                {song.artist} · {song.title}
                            </Text>
                        </li>
                    ))}
                </ol>
            )}
        </section>
    )
}
