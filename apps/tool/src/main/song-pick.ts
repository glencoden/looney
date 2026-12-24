import type { StepDirection } from '@looney/domain/stage'

type PickableSong = { _id: string; artist: string }

export function songByLetter<Song extends PickableSong>(
    songs: readonly Song[],
    letter: string
): Song | null {
    return (
        songs.find(
            ({ artist }) => artist[0]?.toLowerCase() === letter.toLowerCase()
        ) ?? null
    )
}

/** Beside none is the first or the last one. Null past either end. */
export function songBeside<Song extends PickableSong>(
    songs: readonly Song[],
    songId: string | null,
    direction: StepDirection
): Song | null {
    const index = songs.findIndex(({ _id }) => _id === songId)

    if (index === -1) {
        return songs.at(direction === 'next' ? 0 : -1) ?? null
    }

    return songs[index + (direction === 'next' ? 1 : -1)] ?? null
}
