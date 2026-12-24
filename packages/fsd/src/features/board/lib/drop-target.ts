import type { Place } from './change-board'

export const CARD_HEIGHT = 96
export const CARD_STEP = 108

/** `index` counts the shown lips of the list, the dragged one left out. */
export type DropTarget =
    | { place: 'live' }
    | { place: 'withdraw' }
    | { place: Exclude<Place, 'live'>; index: number }

export type Point = { x: number; y: number }

export type BoardGeometry = {
    /** The column under the pointer. */
    column: 'left' | 'right'
    slotBottom: number
    /** Null where the dragged lip cannot be withdrawn. */
    withdrawTop: number | null
    /** Where each list would start, however far it is scrolled. */
    listTop: { left: number; right: number }
    /** Shown lips besides the dragged one. */
    count: { left: number; right: number }
}

/** The pointer chooses the list, the dragged card's top edge the place in it. */
export function dropTargetAt(
    pointer: Point,
    cardTop: number,
    { column, slotBottom, withdrawTop, listTop, count }: BoardGeometry
): DropTarget {
    if (withdrawTop !== null && pointer.y >= withdrawTop) {
        return { place: 'withdraw' }
    }

    if (column === 'left' && pointer.y < slotBottom) {
        return { place: 'live' }
    }

    const index = Math.round((cardTop - listTop[column]) / CARD_STEP)

    return {
        place: column === 'left' ? 'up-next' : 'waiting',
        index: Math.max(0, Math.min(count[column], index)),
    }
}

const TURN_DISTANCE = 96
const EDGE_SHARE = 0.25
const EDGE_DISTANCE = 24

/**
 * On a phone, the page a drag asks for. It turns at the edge, and the first
 * time also after a clear move sideways, since a card may be picked up right
 * at the far edge. Afterwards the thumb is free to move across the page.
 */
export function pageForDrag(
    page: 'left' | 'right',
    {
        x,
        fromX,
        width,
        hasTurned,
    }: { x: number; fromX: number; width: number; hasTurned: boolean }
): 'left' | 'right' {
    const sign = page === 'right' ? -1 : 1
    const moved = (x - fromX) * sign
    const toEdge = page === 'right' ? x : width - x
    const isAtEdge = toEdge < width * EDGE_SHARE && moved >= EDGE_DISTANCE

    return isAtEdge || (!hasTurned && moved >= TURN_DISTANCE)
        ? page === 'right'
            ? 'left'
            : 'right'
        : page
}

const SCROLL_BAND = 80
const SCROLL_SPEED = 14

/** Pixels to scroll a list in this frame while a card is held near its end. */
export function scrollStep(y: number, top: number, bottom: number): number {
    const above = top + SCROLL_BAND - y
    const below = y - (bottom - SCROLL_BAND)
    const depth = (into: number) => Math.min(1, into / SCROLL_BAND)

    if (above > 0) {
        return -SCROLL_SPEED * depth(above)
    }

    return below > 0 ? SCROLL_SPEED * depth(below) : 0
}
