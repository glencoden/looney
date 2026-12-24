'use client'

import {
    Cursor,
    PointerActivationConstraints,
    PointerSensor,
    PreventSelection,
} from '@dnd-kit/dom'
import type { DragDropProvider } from '@dnd-kit/react'
import {
    useEffect,
    useEffectEvent,
    useRef,
    useState,
    type ComponentProps,
    type RefObject,
} from 'react'
import { findLip, type Place } from '../lib/change-board'
import {
    CARD_STEP,
    dropTargetAt,
    pageForDrag,
    scrollStep,
    type DropTarget,
    type Point,
} from '../lib/drop-target'
import type { BoardContent, Lip, LipId } from './board'

type ProviderProps = ComponentProps<typeof DragDropProvider>
type DragStart = Parameters<NonNullable<ProviderProps['onDragStart']>>[0]
type DragMove = Parameters<NonNullable<ProviderProps['onDragMove']>>[0]
type DragEnd = Parameters<NonNullable<ProviderProps['onDragEnd']>>[0]

export type Column = 'left' | 'right'

/** Marks the part of a card that a touch drags at once, without holding it. */
export const GRIP = 'data-grip'

const SENSORS = [
    PointerSensor.configure({
        activationConstraints: ({ pointerType, target }) =>
            pointerType === 'touch' &&
            !(target instanceof Element && target.closest(`[${GRIP}]`))
                ? [
                      new PointerActivationConstraints.Delay({
                          value: 220,
                          tolerance: 8,
                      }),
                  ]
                : [new PointerActivationConstraints.Distance({ value: 4 })],
    }),
]

// The card in hand and the scrolling are the board's own, since the lists
// under them may change during a drag.
const PLUGINS = [Cursor, PreventSelection]

export type LipDrag = {
    /** Tells one drag from the next. */
    key: number
    lip: Lip
    from: Place
    /** From the card's top left corner to the pointer. */
    grab: Point
    width: number
    /** Dropped, and on the way to its place. */
    isLanding: boolean
}

export type Drop = {
    lipId: LipId
    from: Place
    target: DropTarget
    /** The farthest the pointer was from where it started. */
    travel: number
}

type Part<Element> = RefObject<Element | null>

/** What the geometry of a drag is read from. */
export type BoardParts = {
    /** Scrolls sideways between the columns on a phone. */
    pages: Part<HTMLDivElement>
    /** As large as the live card. */
    slot: Part<HTMLDivElement>
    /** Each stands directly in the element that scrolls it. */
    leftList: Part<HTMLOListElement>
    rightList: Part<HTMLOListElement>
    withdrawZone: Part<HTMLDivElement>
    /** The card in hand. */
    card: Part<HTMLDivElement>
}

const LANDING = { duration: 180, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }

const sameTarget = (a: DropTarget | null, b: DropTarget | null) =>
    a?.place === b?.place &&
    (a && 'index' in a ? a.index : null) ===
        (b && 'index' in b ? b.index : null)

/**
 * Carries a lip over the board. What it is held over is worked out anew in
 * every frame from the lists as they are then, so that lips may come and go
 * meanwhile.
 */
export function useLipDrag({
    board,
    shown,
    parts,
    onDrop,
    onLost,
}: {
    board: BoardContent
    /** The lips each list shows. */
    shown: Record<Column, Lip[]>
    parts: BoardParts
    onDrop: (drop: Drop) => void
    /** The lip in hand has gone or moved to another list by itself. */
    onLost: () => void
}) {
    const { pages, slot, leftList, rightList, withdrawZone, card } = parts
    const pointer = useRef<Point>({ x: 0, y: 0 })
    const course = useRef({
        start: { x: 0, y: 0 },
        travel: 0,
        page: 'right' as Column,
        hasTurned: false,
    })

    const [drag, setDrag] = useState<LipDrag | null>(null)
    const [target, setTarget] = useState<DropTarget | null>(null)
    const heldId = drag && !drag.isLanding ? drag.lip._id : null

    /** Null where both lists are in view. */
    function pageInView(): Column | null {
        const box = pages.current

        if (!box || box.scrollWidth <= box.clientWidth + 1) {
            return null
        }

        return box.scrollLeft < box.clientWidth / 2 ? 'left' : 'right'
    }

    function showPage(page: Column) {
        const box = pages.current

        box?.scrollTo({
            left: page === 'left' ? 0 : box.clientWidth,
            behavior: 'smooth',
        })
    }

    function columnUnderPointer(): Column {
        if (pageInView()) {
            return course.current.page
        }

        const right = rightList.current?.getBoundingClientRect().left ?? 0

        return pointer.current.x < right - 16 ? 'left' : 'right'
    }

    function withdrawTop(): number | null {
        return drag?.from === 'live' || !withdrawZone.current
            ? null
            : window.innerHeight - withdrawZone.current.offsetHeight
    }

    function targetNow({ lip, grab }: LipDrag): DropTarget | null {
        if (!slot.current || !leftList.current || !rightList.current) {
            return null
        }

        const others = (lips: Lip[]) =>
            lips.filter(({ _id }) => _id !== lip._id).length

        return dropTargetAt(pointer.current, pointer.current.y - grab.y, {
            column: columnUnderPointer(),
            slotBottom: slot.current.getBoundingClientRect().bottom,
            withdrawTop: withdrawTop(),
            listTop: {
                left: leftList.current.getBoundingClientRect().top,
                right: rightList.current.getBoundingClientRect().top,
            },
            count: { left: others(shown.left), right: others(shown.right) },
        })
    }

    function turnPage() {
        const page = pageInView()

        if (!page) {
            return
        }

        const next = pageForDrag(course.current.page, {
            x: pointer.current.x,
            fromX: course.current.start.x,
            width: window.innerWidth,
            hasTurned: course.current.hasTurned,
        })

        if (next !== course.current.page) {
            course.current.page = next
            course.current.hasTurned = true
            course.current.start = { ...pointer.current }
            showPage(next)
        }
    }

    function scrollList() {
        const list = columnUnderPointer() === 'left' ? leftList : rightList
        const view = list.current?.parentElement

        if (!view) {
            return
        }

        const { top, bottom } = view.getBoundingClientRect()
        const { y } = pointer.current

        // Above the list is the live slot, which is no reason to scroll.
        if (y >= top - 40) {
            view.scrollTop += scrollStep(
                y,
                top,
                Math.min(bottom, withdrawTop() ?? bottom)
            )
        }
    }

    /** Dropping it would undo what someone else has just done to it. */
    function letGoIfLost({ lip, from }: LipDrag): boolean {
        const isLost = findLip(board, lip._id)?.place !== from

        if (isLost) {
            setDrag(null)
            setTarget(null)
            onLost()
        }

        return isLost
    }

    const follow = useEffectEvent(() => {
        if (!drag || !card.current || letGoIfLost(drag)) {
            return
        }

        const { x, y } = pointer.current

        card.current.style.transform = `translate3d(${x - drag.grab.x}px, ${y - drag.grab.y}px, 0)`
        turnPage()

        const next = targetNow(drag)

        if (next?.place !== 'withdraw') {
            scrollList()
        }

        if (!sameTarget(next, target)) {
            setTarget(next)
        }
    })

    useEffect(() => {
        if (heldId === null) {
            return
        }

        let frame = requestAnimationFrame(function step() {
            follow()
            frame = requestAnimationFrame(step)
        })

        return () => cancelAnimationFrame(frame)
    }, [heldId])

    /** The top left corner a dropped card comes to rest at. */
    function restingPlace(at: DropTarget): Point | null {
        if (at.place === 'withdraw') {
            return null
        }

        const element =
            at.place === 'live'
                ? slot.current
                : at.place === 'up-next'
                  ? leftList.current
                  : rightList.current

        if (!element) {
            return null
        }

        const { left, top } = element.getBoundingClientRect()
        const box = pages.current
        const page = pageInView() && course.current.page
        // The page may still be turning.
        const ahead =
            box && page
                ? (page === 'left' ? 0 : box.clientWidth) - box.scrollLeft
                : 0

        return {
            x: left - ahead,
            y: top + ('index' in at ? at.index * CARD_STEP : 0),
        }
    }

    function land(dropped: LipDrag, at: DropTarget) {
        const element = card.current
        const end = () =>
            setDrag((current) =>
                current?.key === dropped.key ? null : current
            )

        if (!element) {
            end()
            return
        }

        const rest = restingPlace(at)
        const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches

        setDrag({ ...dropped, isLanding: true })
        element
            .animate(
                rest
                    ? {
                          transform: `translate3d(${rest.x}px, ${rest.y}px, 0)`,
                      }
                    : { opacity: 0 },
                {
                    ...LANDING,
                    duration: isStill ? 0 : LANDING.duration,
                    fill: 'forwards',
                }
            )
            .finished.then(end, end)
    }

    const provider = {
        sensors: SENSORS,
        plugins: PLUGINS,
        onDragStart: ({ operation }: DragStart) => {
            const { source, position } = operation
            const lipId = source?.id as LipId
            const found = findLip(board, lipId)
            const box = source?.element?.getBoundingClientRect()

            if (!found || !box) {
                return
            }

            const start = { ...position.initial }

            pointer.current = { ...position.current }
            course.current = {
                start,
                travel: 0,
                page: pageInView() ?? 'right',
                hasTurned: false,
            }
            setTarget(null)
            setDrag({
                key: performance.now(),
                lip: found.lip,
                from: found.place,
                grab: { x: start.x - box.left, y: start.y - box.top },
                width: box.width,
                isLanding: false,
            })
        },
        onDragMove: ({ to }: DragMove) => {
            if (to) {
                const { start, travel } = course.current

                pointer.current = { ...to }
                course.current.travel = Math.max(
                    travel,
                    Math.hypot(to.x - start.x, to.y - start.y)
                )
            }
        },
        onDragEnd: ({ canceled }: DragEnd) => {
            if (!drag || drag.isLanding || letGoIfLost(drag)) {
                return
            }

            const aim = canceled ? null : targetNow(drag)

            setTarget(null)

            if (!aim) {
                setDrag(null)
                return
            }

            land(drag, aim)
            onDrop({
                lipId: drag.lip._id,
                from: drag.from,
                target: aim,
                travel: course.current.travel,
            })
        },
    } satisfies ProviderProps

    return {
        provider,
        drag,
        target,
        showPage,
    }
}
