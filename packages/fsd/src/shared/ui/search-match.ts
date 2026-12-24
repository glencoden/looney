export type SearchPart = { text: string; isMatch: boolean }

// Folds each character on its own, so that an index in the folded text is
// the same index in the written one.
function fold(characters: string[]): string[] {
    return characters.map((character) => {
        const lowered = character.toLowerCase()

        return (
            lowered.normalize('NFD').replace(/\p{Diacritic}/gu, '') || lowered
        )
    })
}

function indexOfMatch(text: string[], search: string[], from: number): number {
    for (let at = from; at <= text.length - search.length; at++) {
        if (
            search.every((character, index) => text[at + index] === character)
        ) {
            return at
        }
    }

    return -1
}

/** Splits a text at the occurrences of a search, blind to case and accents. */
export function splitAtMatches(text: string, search: string): SearchPart[] {
    const characters = Array.from(text)
    const folded = fold(characters)
    const needle = fold(Array.from(search.trim()))

    if (needle.length === 0) {
        return [{ text, isMatch: false }]
    }

    const parts: SearchPart[] = []

    function push(from: number, to: number, isMatch: boolean) {
        if (to > from) {
            parts.push({ text: characters.slice(from, to).join(''), isMatch })
        }
    }

    let from = 0
    let at = indexOfMatch(folded, needle, from)

    while (at !== -1) {
        push(from, at, false)
        from = at + needle.length
        push(at, from, true)
        at = indexOfMatch(folded, needle, from)
    }

    push(from, characters.length, false)

    return parts
}

/** Agrees with `Highlight`: a text matches exactly when something is marked. */
export function matchesSearch(text: string, search: string): boolean {
    return (
        search.trim() === '' ||
        splitAtMatches(text, search).some(({ isMatch }) => isMatch)
    )
}
