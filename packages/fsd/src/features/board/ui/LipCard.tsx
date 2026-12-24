import { cn } from '@looney/ui/lib/utils'
import { DotsSixVerticalIcon, StarIcon, TrashIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { LipSlip } from '../../../entities/lip'
import { useNow } from '../../../shared/calendar'
import { waitingTime } from '../lib/duration'
import type { Lip } from '../model/board'
import { GRIP } from '../model/lip-drag'

/** The slip on the board. It lies in a list, in the live slot, or in the hand. */
export function LipCard({
    lip,
    search = '',
    aside,
    waitedUntil,
    menu,
    canDrag,
    isFavoriteShown,
    isFresh = false,
    isHeld = false,
    isDoomed = false,
}: {
    lip: Lip
    search?: string
    /** Beside the singer. How long the lip has waited, where absent. */
    aside?: ReactNode
    /** Null as long as it goes on waiting. */
    waitedUntil: number | null
    menu?: ReactNode
    canDrag: boolean
    isFavoriteShown: boolean
    isFresh?: boolean
    isHeld?: boolean
    /** Held where letting go withdraws it. */
    isDoomed?: boolean
}) {
    return (
        <LipSlip
            singerName={lip.singerName}
            song={lip.song}
            search={search}
            aside={
                aside || <Waiting since={lip.createdAt} until={waitedUntil} />
            }
            mark={
                isFavoriteShown &&
                lip.song.isFavorite && (
                    <StarIcon
                        aria-label="Favourite"
                        weight="fill"
                        className="size-5 shrink-0 text-yellow-500"
                    />
                )
            }
            isDemo={lip.isDemo}
            isFresh={isFresh}
            isRaised={isHeld}
            lead={
                canDrag && (
                    <div
                        {...{ [GRIP]: '' }}
                        className={cn(
                            'relative flex w-11 shrink-0 cursor-grab touch-none items-center justify-center hover:bg-black/5 active:cursor-grabbing active:bg-yellow-300',
                            isHeld && 'bg-yellow-300'
                        )}
                    >
                        <DotsSixVerticalIcon
                            aria-hidden
                            weight="bold"
                            className="size-6"
                        />
                    </div>
                )
            }
            trail={menu}
            overlay={
                isDoomed && (
                    <div className="absolute inset-0 flex items-center justify-center bg-red-200/85">
                        <span className="flex items-center gap-2 border-2 border-black bg-destructive px-4 py-1.5 text-xl font-bold text-white">
                            <TrashIcon weight="fill" />
                            Delete?
                        </span>
                    </div>
                )
            }
        />
    )
}

function Waiting({ since, until }: { since: number; until: number | null }) {
    const now = useNow(15_000)

    return (
        <span className="shrink-0 text-xs font-semibold text-pink-700 tabular-nums">
            {waitingTime((until ?? now) - since)}
        </span>
    )
}
