/** The genre of a song nobody has sorted yet. */
export const UNKNOWN_GENRE = 'Unknown'

const keyOf = (genre: string) => genre.trim().toLowerCase()

/** A genre typed in another case is the one already in use. */
export function adoptGenre(typed: string, inUse: Iterable<string>): string {
    for (const genre of inUse) {
        if (keyOf(genre) === keyOf(typed)) {
            return genre
        }
    }

    return typed
}

export const isUnknownGenre = (genre: string) =>
    keyOf(genre) === keyOf(UNKNOWN_GENRE)

/** Alphabetical, with the unsorted songs last. */
export function compareGenres(a: string, b: string): number {
    return (
        Number(isUnknownGenre(a)) - Number(isUnknownGenre(b)) ||
        a.localeCompare(b, 'en', { sensitivity: 'base' })
    )
}
