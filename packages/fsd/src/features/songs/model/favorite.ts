import { api } from '@looney/api/convex'
import { useMutation } from 'convex/react'

/** Shows in the list and on the song before the server confirms it. */
export function useSetFavorite() {
    return useMutation(api.catalog.song.setFavorite).withOptimisticUpdate(
        (store, { organizationId, songId, isFavorite }) => {
            const songs = store.getQuery(api.catalog.song.list, {
                organizationId,
            })
            const song = store.getQuery(api.catalog.song.get, {
                organizationId,
                songId,
            })

            if (songs) {
                store.setQuery(
                    api.catalog.song.list,
                    { organizationId },
                    songs.map((listed) =>
                        listed._id === songId
                            ? { ...listed, isFavorite }
                            : listed
                    )
                )
            }

            if (song) {
                store.setQuery(
                    api.catalog.song.get,
                    { organizationId, songId },
                    { ...song, isFavorite }
                )
            }
        }
    )
}
