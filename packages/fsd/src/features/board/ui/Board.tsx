'use client'

import { Skeleton } from '@looney/ui/components/skeleton'
import type { ReactNode } from 'react'
import {
    useMembershipIfLoaded,
    type Membership,
} from '../../../entities/membership'
import { useRemoval } from '../../../shared/convex'
import type { AppLink } from '../../../shared/navigation'
import { FullScreenFrame } from '../../../shared/ui'
import { useBoard } from '../model/board'
import { LoadedBoard } from './LoadedBoard'

type BoardProps = {
    /** As the address carries it. */
    sessionId: string
    Link: AppLink
    /** Shown for an address that names no session. */
    missing: ReactNode
    onClose: () => void
    onDeleted: () => void
}

/** Stands outside the shell, and so waits for the membership itself. */
export function Board(props: BoardProps) {
    const membership = useMembershipIfLoaded()

    return membership ? (
        <BoardOfSession organization={membership.organization} {...props} />
    ) : (
        <BoardPending onClose={props.onClose} />
    )
}

function BoardPending({ onClose }: Pick<BoardProps, 'onClose'>) {
    return (
        <FullScreenFrame title="" onClose={onClose} isBodyFixed>
            <div
                aria-busy
                className="mx-auto grid h-full max-w-6xl md:grid-cols-2"
            >
                <div className="hidden pt-4 px-shell md:block">
                    <Skeleton className="mx-auto h-36 max-w-lg" />
                </div>
                <div className="px-shell">
                    <div className="mx-auto flex max-w-lg flex-col gap-3 pt-4">
                        <Skeleton className="mb-12 h-11" />
                        <Skeleton className="h-24" />
                        <Skeleton className="h-24" />
                        <Skeleton className="h-24" />
                    </div>
                </div>
            </div>
        </FullScreenFrame>
    )
}

function BoardOfSession({
    organization,
    sessionId,
    Link,
    missing,
    onClose,
    onDeleted,
}: BoardProps & { organization: Membership['organization'] }) {
    const ids = { organizationId: organization._id, sessionId }
    const board = useBoard(ids)
    const { isRemoved, remove } = useRemoval(onDeleted)

    if (board === null && !isRemoved) {
        return missing
    }

    return board ? (
        <LoadedBoard
            ids={ids}
            board={board}
            sessionHref={`/${organization.slug}/events/sessions/${sessionId}`}
            Link={Link}
            remove={remove}
            onClose={onClose}
        />
    ) : (
        <BoardPending onClose={onClose} />
    )
}
