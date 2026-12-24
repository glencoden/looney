import type { TextBound } from '../text-bound'

export const SETLIST_TITLE: TextBound = {
    field: 'setlistTitle',
    maxLength: 120,
    required: true,
}

/** Splits two setlists into what only one of them holds and what both do. */
export function compareSetlists<Id>(
    first: readonly Id[],
    second: readonly Id[]
): { onlyFirst: Id[]; onlySecond: Id[]; both: Id[] } {
    const inFirst = new Set(first)
    const inSecond = new Set(second)

    return {
        onlyFirst: first.filter((id) => !inSecond.has(id)),
        onlySecond: second.filter((id) => !inFirst.has(id)),
        both: first.filter((id) => inSecond.has(id)),
    }
}
