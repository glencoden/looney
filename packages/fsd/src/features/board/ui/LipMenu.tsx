import { Button } from '@looney/ui/components/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@looney/ui/components/dropdown-menu'
import {
    ArrowCounterClockwiseIcon,
    ArrowDownIcon,
    ArrowLineUpIcon,
    ArrowUpIcon,
    BroadcastIcon,
    DotsThreeVerticalIcon,
    ListPlusIcon,
    TrashIcon,
    TrayArrowDownIcon,
} from '@phosphor-icons/react'
import type { Place } from '../lib/change-board'
import type { Lip } from '../model/board'

export type LipAct =
    | 'call-live'
    | 'up-next'
    | 'waiting'
    | 'to-top'
    | 'up'
    | 'down'
    | 'reset-lyrics'
    | 'withdraw'

/** Everything dragging can do, for a keyboard or a single thumb. */
export function LipMenu({
    lip,
    place,
    isFirst = false,
    isLast = false,
    onAct,
}: {
    lip: Lip
    place: Place
    isFirst?: boolean
    isLast?: boolean
    onAct: (act: LipAct) => void
}) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={
                    <Button
                        variant="ghost"
                        className="h-full w-11 px-0 active:bg-yellow-300"
                        aria-label={`${lip.singerName}, ${lip.song.title}`}
                        data-menu-of={lip._id}
                    />
                }
            >
                <DotsThreeVerticalIcon weight="bold" className="size-6" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuGroup>
                    <DropdownMenuLabel className="break-words">
                        {lip.singerName}
                        <br />
                        {lip.song.artist} · {lip.song.title}
                    </DropdownMenuLabel>
                    {place === 'live' ? (
                        <DropdownMenuItem onClick={() => onAct('reset-lyrics')}>
                            <ArrowCounterClockwiseIcon weight="bold" />
                            Restart lyrics
                        </DropdownMenuItem>
                    ) : (
                        <DropdownMenuItem onClick={() => onAct('call-live')}>
                            <BroadcastIcon weight="bold" />
                            Call live
                        </DropdownMenuItem>
                    )}
                    {place !== 'up-next' && (
                        <DropdownMenuItem onClick={() => onAct('up-next')}>
                            <ListPlusIcon weight="bold" />
                            Up next
                        </DropdownMenuItem>
                    )}
                    {place !== 'waiting' && (
                        <DropdownMenuItem onClick={() => onAct('waiting')}>
                            <TrayArrowDownIcon weight="bold" />
                            Back to waiting
                        </DropdownMenuItem>
                    )}
                </DropdownMenuGroup>
                {place !== 'live' && (
                    <>
                        <DropdownMenuSeparator />
                        <DropdownMenuGroup>
                            <DropdownMenuItem
                                disabled={isFirst}
                                onClick={() => onAct('to-top')}
                            >
                                <ArrowLineUpIcon weight="bold" />
                                Move to top
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                disabled={isFirst}
                                onClick={() => onAct('up')}
                            >
                                <ArrowUpIcon weight="bold" />
                                Move up
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                disabled={isLast}
                                onClick={() => onAct('down')}
                            >
                                <ArrowDownIcon weight="bold" />
                                Move down
                            </DropdownMenuItem>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            variant="destructive"
                            onClick={() => onAct('withdraw')}
                        >
                            <TrashIcon weight="bold" />
                            Withdraw
                        </DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
