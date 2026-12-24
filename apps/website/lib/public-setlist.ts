import { api } from '@looney/api/convex'
import { publicSetlistContent } from '@looney/fsd/features/public-setlist'
import { fetchQuery } from 'convex/nextjs'
import { cache } from 'react'

/**
 * Null for an unknown setlist and for one that is not public. Read anew for
 * every request: revalidation would answer the first visitor after a change
 * with the old page, however long ago the change was.
 */
export const readPublicSetlist = cache(async (publicId: string) => {
    const setlist = await fetchQuery(api.catalog.setlist.readPublic, {
        publicId,
    })

    return setlist && publicSetlistContent(setlist)
})
