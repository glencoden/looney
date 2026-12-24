import { compareGenres } from './genre'

type Named = { artist: string; title: string }

export function compareSongs(a: Named, b: Named): number {
    const options = { sensitivity: 'base', numeric: true } as const

    return (
        a.artist.localeCompare(b.artist, 'en', options) ||
        a.title.localeCompare(b.title, 'en', options)
    )
}

/** Genres in order, each with its songs by artist and title. */
export function groupByGenre<Song extends Named & { genre: string }>(
    songs: readonly Song[]
): { genre: string; songs: Song[] }[] {
    const groups = new Map<string, Song[]>()

    for (const song of songs) {
        groups.set(song.genre, [...(groups.get(song.genre) ?? []), song])
    }

    return [...groups]
        .sort(([a], [b]) => compareGenres(a, b))
        .map(([genre, members]) => ({
            genre,
            songs: members.sort(compareSongs),
        }))
}
