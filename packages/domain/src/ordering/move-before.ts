/**
 * Puts an item in front of another, or at the end for an anchor of null. The
 * neighbour names the place, so a move still means the same after others have
 * changed the list. With the item or the anchor gone, nothing moves.
 */
export function moveBefore<Key>(
    keys: readonly Key[],
    moved: Key,
    anchor: Key | null
): Key[] {
    const others = keys.filter((key) => key !== moved)
    const at = anchor === null ? others.length : others.indexOf(anchor)

    return others.length === keys.length || at === -1
        ? [...keys]
        : [...others.slice(0, at), moved, ...others.slice(at)]
}
