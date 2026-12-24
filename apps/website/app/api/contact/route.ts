import { ORGANIZATION_SLUG } from '@/lib/site'
import { api } from '@looney/api/convex'
import { fetchMutation } from 'convex/nextjs'
import { ConvexError } from 'convex/values'

const MAX_BODY_LENGTH = 32_000

const refused = (refusal: unknown, status: number) =>
    Response.json({ refusal }, { status })

/**
 * Hands the contact form's message to Convex, so that a visitor's browser
 * talks to this site alone. A refusal goes back as Convex gave it.
 */
export async function POST(request: Request) {
    // A form of another site can post, but not as JSON.
    if (!request.headers.get('content-type')?.includes('application/json')) {
        return refused(null, 415)
    }

    const text = await request.text()
    let body: Record<string, unknown>

    try {
        body = text.length <= MAX_BODY_LENGTH ? JSON.parse(text) : null
    } catch {
        return refused(null, 400)
    }

    if (typeof body !== 'object' || body === null) {
        return refused(null, 400)
    }

    const field = (name: string) => {
        const value = body[name]

        return typeof value === 'string' ? value : ''
    }

    try {
        await fetchMutation(api.site.contactMessage.send, {
            organizationSlug: ORGANIZATION_SLUG,
            name: field('name'),
            email: field('email'),
            message: field('message'),
            eventDate: field('eventDate'),
            eventPlace: field('eventPlace'),
            website: field('website'),
            filledInMs:
                typeof body.filledInMs === 'number' &&
                Number.isFinite(body.filledInMs)
                    ? body.filledInMs
                    : 0,
        })

        return Response.json({ ok: true })
    } catch (error) {
        if (error instanceof ConvexError) {
            return refused(error.data, 422)
        }

        console.error('The contact message did not reach Convex', error)

        return refused(null, 502)
    }
}
