import { groupByGenre } from '@looney/domain/catalog'
import { matchesSearch } from '../../../shared/ui'

type Sought = { artist: string; title: string; genre: string }

/** The songs whose artist or title matches, by genre. */
export function searchSongs<Song extends Sought>(
    songs: readonly Song[],
    search: string
) {
    return groupByGenre(
        songs.filter(
            ({ artist, title }) =>
                matchesSearch(artist, search) || matchesSearch(title, search)
        )
    )
}
