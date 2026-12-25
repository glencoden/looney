import type { Page } from '@playwright/test'
import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { calendarDayIn, HOME_TIME_ZONE } from '@looney/domain/calendar-day'
import { ConvexHttpClient } from 'convex/browser'
import { CONVEX_URL, ORGANIZATION_SLUG } from './environment'

/**
 * What a journey finds there already, written with the rights of whoever is
 * signed in on the page.
 */
export async function bandOf(page: Page, runName: string) {
    const token = await page.evaluate(async () => {
        const response = await fetch('/api/auth/convex/token')
        const body = (await response.json()) as { token: string }

        return body.token
    })
    const client = new ConvexHttpClient(CONVEX_URL)

    client.setAuth(token)

    const me = await client.query(api.identity.user.me, {})
    const organizationId = me!.memberships.find(
        ({ organization }) => organization.slug === ORGANIZATION_SLUG
    )!.organization._id

    async function createSetlist(
        songs: { title: string; lyrics?: string }[]
    ): Promise<Id<'setlist'>> {
        const setlistId = await client.mutation(api.catalog.setlist.create, {
            organizationId,
            title: `Setlist ${runName}`,
        })

        for (const { title, lyrics = 'La la' } of songs) {
            await client.mutation(api.catalog.setlist.setSong, {
                organizationId,
                setlistId,
                songId: await client.mutation(api.catalog.song.create, {
                    organizationId,
                    artist: 'The Testers',
                    title: `${title} ${runName}`,
                    genre: 'Rock',
                    lyrics,
                }),
                isIncluded: true,
            })
        }

        return setlistId
    }

    /** Today, so that its session starts at once. */
    const createEvent = (title: string) =>
        client.mutation(api.event.event.create, {
            organizationId,
            title,
            date: calendarDayIn(Date.now(), HOME_TIME_ZONE),
            location: 'Harbour',
        })

    /** Running from now on. */
    async function createSession(setlistId: Id<'setlist'>) {
        const sessionId = await client.mutation(api.karaoke.session.create, {
            organizationId,
            title: `Gig ${runName}`,
            setlistId,
            hideFavorites: false,
        })
        const session = await client.query(api.karaoke.session.get, {
            organizationId,
            sessionId,
        })

        return { sessionId, joinCode: session!.joinCode }
    }

    return { createSetlist, createEvent, createSession }
}
