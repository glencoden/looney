import { api } from '@looney/api/convex'
import { useMutation } from 'convex/react'
import { changeQuery } from '../../../shared/convex'

/** Shows in the list and on the song before the server confirms it. */
export function useSetFavorite() {
    return useMutation(api.catalog.song.setFavorite).withOptimisticUpdate(
        (store, { organizationId, songId, isFavorite }) => {
            changeQuery(
                store,
                api.catalog.song.list,
                { organizationId },
                (songs) =>
                    songs.map((listed) =>
                        listed._id === songId
                            ? { ...listed, isFavorite }
                            : listed
                    )
            )
            changeQuery(
                store,
                api.catalog.song.get,
                { organizationId, songId },
                (song) => ({ ...song, isFavorite })
            )
        }
    )
}
