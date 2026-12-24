/**
 * The lip of the whole queue in front of which a place in the shown part of it
 * lies, or null for the end. The place follows the shown lip above it, so that
 * lips hidden by a search stay behind the moved one.
 */
export function anchorAt<Id>(
    queue: readonly Id[],
    shown: readonly Id[],
    moved: Id,
    index: number
): Id | null {
    const others = queue.filter((id) => id !== moved)
    const shownOthers = shown.filter((id) => id !== moved)

    if (index <= 0) {
        return shownOthers[0] ?? null
    }

    const above = shownOthers[Math.min(index, shownOthers.length) - 1]

    return above === undefined
        ? null
        : (others[others.indexOf(above) + 1] ?? null)
}
