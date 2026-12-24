import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { groupByGenre } from '@looney/domain/catalog'
import type { FunctionReturnType } from 'convex/server'
import { useAuthenticatedQuery } from '../../../shared/convex'
import { matchesSearch } from '../../../shared/ui'

export type Song = FunctionReturnType<typeof api.catalog.song.list>[number]

/** Every song of the organization, without lyrics. Undefined while loading. */
export function useSongs(
    organizationId: Id<'organization'>
): Song[] | undefined {
    return useAuthenticatedQuery(api.catalog.song.list, { organizationId })
}

/** The songs whose artist or title matches, by genre. */
export function searchByGenre(songs: Song[], search: string) {
    return groupByGenre(
        songs.filter(
            ({ artist, title }) =>
                matchesSearch(artist, search) || matchesSearch(title, search)
        )
    )
}
