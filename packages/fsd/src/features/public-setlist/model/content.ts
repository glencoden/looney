import type { api } from '@looney/api/convex'
import { groupByGenre, isUnknownGenre } from '@looney/domain/catalog'
import type { FunctionReturnType } from 'convex/server'

type ReadSetlist = NonNullable<
    FunctionReturnType<typeof api.catalog.setlist.readPublic>
>

export type PublicSong = Pick<
    ReadSetlist['songs'][number],
    'artist' | 'title' | 'isFavorite'
>

export type PublicSetlistContent = {
    title: string
    band: string
    genres: { name: string; songs: PublicSong[] }[]
}

/** What the page, its print and its PDF all show. */
export function publicSetlistContent({
    title,
    band,
    songs,
}: ReadSetlist): PublicSetlistContent {
    const genres = groupByGenre(songs)

    return {
        title,
        band,
        genres: genres.map(({ genre, songs: members }) => ({
            name: !isUnknownGenre(genre)
                ? genre
                : genres.length > 1
                  ? 'Weitere Songs'
                  : 'Songs',
            songs: members,
        })),
    }
}
