import { DragDropProvider } from '@dnd-kit/react'
import { isQueued } from '@looney/domain/karaoke'
import { buttonVariants } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import { ArrowDownIcon } from '@phosphor-icons/react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import { useSessionState } from '../../../entities/session'
import type { AppLink } from '../../../shared/navigation'
import { FullScreenFrame, matchesSearch, SearchField } from '../../../shared/ui'
import { findLip, lipsAt, type Place } from '../lib/change-board'
import { firstName } from '../lib/first-name'
import { anchorAt } from '../lib/queue-anchor'
import { useArrivals } from '../model/arrivals'
import type { BoardContent, BoardIds, Lip, LipId } from '../model/board'
import { isUnconfirmed, useBoardCommands } from '../model/commands'
import { useLipDrag, type Column, type Drop } from '../model/lip-drag'
import { AddDemoLip } from './AddDemoLip'
import { CloseSession, FullScreenToggle } from './BoardControls'
import { LipCard } from './LipCard'
import { Draggable, LipList } from './LipList'
import { LipMenu, type LipAct } from './LipMenu'
import { LiveFor, LiveSlot } from './LiveSlot'
import { Notices } from './Notices'
import { PageDots } from './PageDots'
import { Standing } from './Standing'
import { WithdrawZone } from './WithdrawZone'

/** Less is a card nudged by accident, which must not touch the stage. */
const RESET_TRAVEL = 48

export function LoadedBoard({
    ids,
    board,
    sessionHref,
    Link,
    remove,
    onClose,
}: {
    ids: BoardIds
    board: BoardContent
    sessionHref: string
    Link: AppLink
    remove: (act: () => Promise<unknown>) => Promise<void>
    onClose: () => void
}) {
    const { user } = useMembership()
    const { session, live, upNext, waiting } = board
    const state = useSessionState(session)
    const isOpen = state !== 'ended'
    const commands = useBoardCommands(ids, board)
    const fresh = useArrivals(board)
    const [search, setSearch] = useState('')
    // Lips moved during a search stay in sight, whether they match or not.
    const [kept, setKept] = useState<ReadonlySet<LipId>>(new Set())
    const pages = useRef<HTMLDivElement>(null)
    const slot = useRef<HTMLDivElement>(null)
    const leftList = useRef<HTMLOListElement>(null)
    const rightList = useRef<HTMLOListElement>(null)
    const withdrawZone = useRef<HTMLDivElement>(null)
    const held = useRef<HTMLDivElement>(null)
    const [page, setPage] = useState<Column>('right')
    const [announcement, setAnnouncement] = useState('')

    const shownWaiting = waiting.filter(
        ({ _id, singerName, song }) =>
            kept.has(_id) ||
            [singerName, song.artist, song.title].some((text) =>
                matchesSearch(text, search)
            )
    )
    const shown = { left: upNext, right: shownWaiting }
    const { provider, drag, target, showPage } = useLipDrag({
        board,
        shown,
        parts: { pages, slot, leftList, rightList, withdrawZone, card: held },
        onDrop: drop,
        onLost: commands.refuseAsChanged,
    })
    const heldId = drag?.lip._id ?? null
    const isDragging = drag !== null && !drag.isLanding
    const freshWaiting = waiting.filter(({ _id }) => fresh.has(_id)).length

    // Opens on the waiting lips, where guests' lips come in.
    useLayoutEffect(() => {
        const box = pages.current

        box?.scrollTo({ left: box.clientWidth, behavior: 'instant' })
    }, [])

    function moveTo(
        lipId: LipId,
        place: Exclude<Place, 'live'>,
        index: number
    ) {
        const queue = lipsAt(board, place).map(({ _id }) => _id)
        const list = (place === 'waiting' ? shownWaiting : upNext).map(
            ({ _id }) => _id
        )

        if (list.indexOf(lipId) === index) {
            return
        }

        setKept((all) => new Set([...all, lipId]))
        commands.move(lipId, place, anchorAt(queue, list, lipId, index))
    }

    function drop({ lipId, from, target, travel }: Drop) {
        if (target.place === 'withdraw') {
            void commands.withdraw(lipId)
        } else if (target.place !== 'live') {
            moveTo(lipId, target.place, target.index)
        } else if (from !== 'live') {
            commands.callLive(lipId)
        } else if (travel >= RESET_TRAVEL) {
            commands.resetLyrics()
        }
    }

    function act(lip: Lip, done: LipAct) {
        const place = findLip(board, lip._id)?.place

        if (!place) {
            return
        }

        const index = shownIndex(place, lip)

        switch (done) {
            case 'call-live':
                commands.callLive(lip._id)
                setAnnouncement(`${lip.singerName} is live`)
                break
            case 'up-next':
                // The live lip had its turn already, so it is next again.
                moveTo(lip._id, 'up-next', place === 'live' ? 0 : upNext.length)
                setAnnouncement(`${lip.singerName} is up next`)
                break
            case 'waiting':
                moveTo(lip._id, 'waiting', 0)
                setAnnouncement(`${lip.singerName} is waiting`)
                break
            case 'reset-lyrics':
                commands.resetLyrics()
                break
            case 'withdraw':
                void commands.withdraw(lip._id)
                focusSoon(`[data-undo="${lip._id}"]`)
                return
            default:
                if (isQueued(place)) {
                    moveTo(
                        lip._id,
                        place,
                        done === 'to-top' ? 0 : index + (done === 'up' ? -1 : 1)
                    )
                }
        }

        focusSoon(`[data-menu-of="${lip._id}"]`)
    }

    function shownIndex(place: Place, lip: Lip) {
        return (
            place === 'waiting' ? shownWaiting : lipsAt(board, place)
        ).findIndex(({ _id }) => _id === lip._id)
    }

    const card = (lip: Lip, place: Place, isFirst = false, isLast = false) => {
        const canAct = isOpen && !isUnconfirmed(lip._id)

        return (
            <Draggable id={lip._id} disabled={!canAct}>
                <LipCard
                    lip={lip}
                    search={place === 'waiting' ? search : ''}
                    aside={place === 'live' ? <LiveFor lip={lip} /> : undefined}
                    canDrag={canAct}
                    waitedUntil={session.endedAt}
                    isFavoriteShown={!session.hideFavorites}
                    isFresh={fresh.has(lip._id)}
                    menu={
                        canAct && (
                            <LipMenu
                                lip={lip}
                                place={place}
                                isFirst={isFirst}
                                isLast={isLast}
                                onAct={(done) => act(lip, done)}
                            />
                        )
                    }
                />
            </Draggable>
        )
    }

    const gapIn = (place: Place) =>
        isDragging && target && target.place === place && 'index' in target
            ? target.index
            : null

    return (
        <FullScreenFrame
            title={session.title}
            detail={<Standing board={board} state={state} />}
            isBodyFixed
            controls={
                <div className={cn('flex items-center', isOpen && '-mr-2')}>
                    {isOpen && (
                        <AddDemoLip
                            joinCode={session.joinCode}
                            defaultSinger={firstName(user)}
                            onAdd={(lip) => {
                                commands.addDemo(lip)
                                setSearch('')
                                scrollToEnd(rightList.current)
                            }}
                        />
                    )}
                    <FullScreenToggle />
                    {isOpen ? (
                        <CloseSession
                            session={session}
                            state={state}
                            queued={upNext.length + waiting.length}
                            remove={remove}
                        />
                    ) : (
                        <Link
                            href={sessionHref}
                            className={buttonVariants({
                                variant: 'accent',
                            })}
                        >
                            Session
                        </Link>
                    )}
                </div>
            }
            onClose={onClose}
        >
            <DragDropProvider {...provider}>
                <div className="relative flex h-full flex-col">
                    <div
                        ref={pages}
                        onScroll={({ currentTarget }) => {
                            const { scrollLeft, clientWidth } = currentTarget
                            setPage(
                                scrollLeft < clientWidth / 2 ? 'left' : 'right'
                            )
                        }}
                        className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-none [scrollbar-width:none] md:snap-none md:overflow-hidden"
                    >
                        <BoardColumn>
                            <ColumnHead>
                                {isOpen && (
                                    <LiveSlot
                                        ref={slot}
                                        lyricsResetAt={session.lyricsResetAt}
                                        isDragging={isDragging}
                                        isTarget={
                                            isDragging &&
                                            target?.place === 'live'
                                        }
                                        isLiveHeld={drag?.from === 'live'}
                                        empty={
                                            isDragging
                                                ? 'Drop here'
                                                : 'Nobody is live'
                                        }
                                    >
                                        {live && (
                                            <div
                                                key={live._id}
                                                className={cn(
                                                    live._id === heldId &&
                                                        'opacity-0',
                                                    isDragging &&
                                                        target?.place ===
                                                            'live' &&
                                                        'opacity-40'
                                                )}
                                            >
                                                {card(live, 'live')}
                                            </div>
                                        )}
                                    </LiveSlot>
                                )}
                                <ListHeading
                                    title="Up next"
                                    count={upNext.length}
                                />
                            </ColumnHead>
                            <ListView>
                                <LipList
                                    ref={leftList}
                                    label="Up next"
                                    lips={upNext}
                                    heldId={heldId}
                                    gap={gapIn('up-next')}
                                    empty="Nobody is up next"
                                >
                                    {(lip, index) =>
                                        card(
                                            lip,
                                            'up-next',
                                            index === 0,
                                            index === upNext.length - 1
                                        )
                                    }
                                </LipList>
                            </ListView>
                        </BoardColumn>
                        <BoardColumn>
                            <ColumnHead>
                                <SearchField
                                    label="Singer, artist or title"
                                    value={search}
                                    onValueChange={(next) => {
                                        setSearch(next)
                                        setKept(new Set())
                                    }}
                                />
                                <ListHeading
                                    title="Waiting"
                                    count={
                                        search.trim() === ''
                                            ? waiting.length
                                            : `${shownWaiting.length} of ${waiting.length}`
                                    }
                                >
                                    {freshWaiting > 0 && (
                                        <button
                                            type="button"
                                            className="relative flex h-6 touch-manipulation items-center gap-1 border-2 border-black bg-accent px-2 text-xs font-bold text-black after:absolute after:-inset-2.5 active:bg-yellow-300"
                                            onClick={() =>
                                                scrollToEnd(rightList.current)
                                            }
                                        >
                                            {freshWaiting} new
                                            <ArrowDownIcon weight="bold" />
                                        </button>
                                    )}
                                </ListHeading>
                            </ColumnHead>
                            <ListView>
                                <LipList
                                    ref={rightList}
                                    label="Waiting"
                                    lips={shownWaiting}
                                    heldId={heldId}
                                    gap={gapIn('waiting')}
                                    empty={
                                        search.trim() === '' ? (
                                            'Nobody is waiting'
                                        ) : (
                                            <span className="min-w-0 break-words">
                                                Nothing matches “{search.trim()}
                                                ”
                                            </span>
                                        )
                                    }
                                >
                                    {(lip, index) =>
                                        card(
                                            lip,
                                            'waiting',
                                            index === 0,
                                            index === shownWaiting.length - 1
                                        )
                                    }
                                </LipList>
                            </ListView>
                        </BoardColumn>
                    </div>
                    <PageDots
                        page={page}
                        hasNews={freshWaiting > 0}
                        onShow={showPage}
                    />
                    <div
                        className={cn(
                            'absolute inset-x-4 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-md md:bottom-6',
                            isDragging && 'invisible'
                        )}
                    >
                        <Notices commands={commands} canUndo={isOpen} />
                    </div>
                    <WithdrawZone
                        ref={withdrawZone}
                        isShown={isDragging && drag.from !== 'live'}
                        isTarget={target?.place === 'withdraw'}
                    />
                </div>
            </DragDropProvider>
            {drag && (
                <div
                    key={drag.key}
                    ref={held}
                    aria-hidden
                    className="pointer-events-none fixed top-0 left-0 z-40 will-change-transform"
                    style={{ width: drag.width }}
                >
                    <div
                        className={cn(
                            'transition-transform duration-150',
                            !drag.isLanding && 'scale-[1.04] rotate-1'
                        )}
                    >
                        <LipCard
                            lip={drag.lip}
                            aside={
                                drag.from === 'live' && (
                                    <LiveFor lip={drag.lip} />
                                )
                            }
                            canDrag
                            waitedUntil={session.endedAt}
                            isFavoriteShown={!session.hideFavorites}
                            isHeld={!drag.isLanding}
                            isDoomed={
                                isDragging && target?.place === 'withdraw'
                            }
                        />
                    </div>
                </div>
            )}
            <p aria-live="polite" className="sr-only">
                {announcement}
            </p>
        </FullScreenFrame>
    )
}

/** After the menu has closed and the lip stands in its new place. */
function focusSoon(selector: string) {
    setTimeout(
        () =>
            document
                .querySelector<HTMLElement>(selector)
                ?.focus({ preventScroll: true }),
        200
    )
}

/** Once what was just added is there. */
function scrollToEnd(list: HTMLElement | null) {
    setTimeout(
        () => list?.scrollIntoView({ block: 'end', behavior: 'smooth' }),
        50
    )
}

function BoardColumn({ children }: { children: ReactNode }) {
    return (
        <div className="flex h-full w-full shrink-0 snap-start snap-always flex-col md:w-1/2">
            {children}
        </div>
    )
}

function ColumnHead({ children }: { children: ReactNode }) {
    return (
        <div className="shrink-0 pt-6 px-shell">
            <div className="mx-auto max-w-lg">{children}</div>
        </div>
    )
}

/** Its padding leaves room to lift the last card clear of thumb and notices. */
function ListView({ children }: { children: ReactNode }) {
    return (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain pt-1 px-shell pb-40">
            {children}
        </div>
    )
}

function ListHeading({
    title,
    count,
    children,
}: {
    title: string
    count: ReactNode
    children?: ReactNode
}) {
    return (
        <div className="flex h-12 items-center gap-3">
            <Text variant="heading">{title}</Text>
            <Text as="span" variant="heading" numeric className="opacity-70">
                {count}
            </Text>
            <div className="ml-auto">{children}</div>
        </div>
    )
}
