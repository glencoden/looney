export type MoveDirection = 'up' | 'down'

/** Swaps an item with its neighbour. At the end of the list nothing moves. */
export function moveStep<Item>(
    items: readonly Item[],
    isMoved: (item: Item) => boolean,
    direction: MoveDirection
): Item[] {
    const moved = [...items]
    const from = moved.findIndex(isMoved)
    const to = direction === 'up' ? from - 1 : from + 1
    const item = moved[from]
    const neighbour = moved[to]

    if (item !== undefined && neighbour !== undefined) {
        moved[from] = neighbour
        moved[to] = item
    }

    return moved
}
