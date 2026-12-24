import { api } from '@looney/api/convex'
import { calendarDayIn, HOME_TIME_ZONE } from '@looney/domain/calendar-day'
import { fetchQuery } from 'convex/nextjs'
import { PHASE_PRODUCTION_BUILD } from 'next/constants'
import { cache } from 'react'
import { ORGANIZATION_SLUG } from './site'

/** How old a page may be before the next visit has it made anew, in seconds. */
export const SITE_DATA_MAX_AGE = 60

/**
 * What the organization shows the public, read once per rendering. A build
 * that cannot reach Convex goes on with empty lists, to be filled by the first
 * regeneration; a regeneration that cannot fails, and the page from before
 * keeps being served.
 */
export const readSiteData = cache(async () => {
    const today = calendarDayIn(Date.now(), HOME_TIME_ZONE)
    const organization = { organizationSlug: ORGANIZATION_SLUG }

    try {
        const [events, songs, references] = await Promise.all([
            fetchQuery(api.event.event.listPublic, { ...organization, today }),
            fetchQuery(api.catalog.setlist.readWebsite, organization),
            fetchQuery(api.site.reference.listPublic, organization),
        ])

        return { today, events, songs, references }
    } catch (error) {
        // eslint-disable-next-line turbo/no-undeclared-env-vars -- set by Next itself, not by a deployment
        if (process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD) {
            throw error
        }

        console.warn('Convex did not answer, building with empty lists', error)

        return { today, events: [], songs: [], references: [] }
    }
})

export type SiteData = Awaited<ReturnType<typeof readSiteData>>
