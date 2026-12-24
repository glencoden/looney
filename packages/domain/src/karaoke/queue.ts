export type Placed<Key> = { key: Key; position: number }

/** Where a lip goes that joins the end of an ordered list. */
export function endPosition(lastPosition: number | undefined): number {
    return Math.floor(lastPosition ?? 0) + 1
}

function positionBetween(
    before: number | undefined,
    after: number | undefined
): number | null {
    if (after === undefined) {
        return endPosition(before)
    }

    const position = before === undefined ? after - 1 : (before + after) / 2

    return position < after && (before === undefined || position > before)
        ? position
        : null
}

/**
 * The positions to write so that `moved` stands in front of `anchor`, or at the
 * end for an anchor of null. `queue` is the list it goes to, in order, whether
 * or not it is there already. The neighbour names the place, so that a move
 * still means the same after others have changed the list. Usually only `moved`
 * gets a new position, so that two moves at once touch different lips.
 *
 * With the anchor gone, a lip of this list stays where it is, and one from
 * elsewhere goes to the end.
 */
export function placeInQueue<Key>(
    queue: readonly Placed<Key>[],
    moved: Key,
    anchor: Key | null
): Placed<Key>[] {
    const others = queue.filter(({ key }) => key !== moved)
    const found = others.findIndex(({ key }) => key === anchor)
    const isAnchorGone = anchor !== null && found === -1

    if (isAnchorGone && others.length < queue.length) {
        return []
    }

    const at = found === -1 ? others.length : found
    const position = positionBetween(
        others[at - 1]?.position,
        others[at]?.position
    )

    if (position !== null) {
        return [{ key: moved, position }]
    }

    return [
        ...others.slice(0, at).map(({ key }) => key),
        moved,
        ...others.slice(at).map(({ key }) => key),
    ].map((key, index) => ({ key, position: index + 1 }))
}
