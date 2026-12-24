import { cn } from '@looney/ui/lib/utils'
import { DotsSixVerticalIcon, StarIcon, TrashIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { Highlight } from '../../../shared/ui'
import { waitingTime } from '../lib/duration'
import type { Lip } from '../model/board'
import { useNow } from '../model/clock'
import { GRIP } from '../model/lip-drag'

/** The paper slip. It lies in a list, in the live slot, or in the hand. */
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
        <div
            className={cn(
                'surface-paper relative flex h-24 border-2 border-black bg-white shadow-brutal select-none [-webkit-touch-callout:none]',
                isHeld && 'shadow-brutal-lg'
            )}
        >
            {isFresh && (
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 animate-arrive"
                />
            )}
            {lip.isDemo && <div aria-hidden className="shimmer-border" />}
            {canDrag ? (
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
            ) : (
                <div className="w-4 shrink-0" />
            )}
            <div className="relative flex min-w-0 flex-1 flex-col justify-center">
                <div className="flex items-baseline gap-2">
                    <span className="min-w-0 flex-1 truncate text-base leading-6 font-bold">
                        <Highlight text={lip.singerName} search={search} />
                    </span>
                    {aside || (
                        <Waiting since={lip.createdAt} until={waitedUntil} />
                    )}
                </div>
                <span className="truncate text-xs leading-5 font-medium">
                    <Highlight text={lip.song.artist} search={search} />
                </span>
                <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-lg leading-6 font-medium">
                        <Highlight text={lip.song.title} search={search} />
                    </span>
                    {isFavoriteShown && lip.song.isFavorite && (
                        <StarIcon
                            aria-label="Favourite"
                            weight="fill"
                            className="size-5 shrink-0 text-yellow-500"
                        />
                    )}
                </div>
            </div>
            {menu || <div className="w-4 shrink-0" />}
            {isDoomed && (
                <div className="absolute inset-0 flex items-center justify-center bg-red-200/85">
                    <span className="flex items-center gap-2 border-2 border-black bg-destructive px-4 py-1.5 text-xl font-bold text-white">
                        <TrashIcon weight="fill" />
                        Delete?
                    </span>
                </div>
            )}
        </div>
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
