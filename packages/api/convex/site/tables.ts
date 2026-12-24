import { defineTable } from 'convex/server'
import { v } from 'convex/values'

export const siteTables = {
    reference: defineTable({
        organizationId: v.id('organization'),
        name: v.string(),
        /** Empty where the logo leads nowhere. */
        url: v.string(),
        /** A file that `inspectLogo` has passed, stored under the type it found. */
        logoId: v.id('_storage'),
        position: v.number(),
    }).index('by_organizationId_and_position', ['organizationId', 'position']),

    contact_message: defineTable({
        organizationId: v.id('organization'),
        name: v.string(),
        email: v.string(),
        message: v.string(),
        eventDate: v.optional(v.string()),
        eventPlace: v.optional(v.string()),
        /** Whether the mail to the band's inbox has left. */
        delivery: v.union(
            v.object({ status: v.literal('pending') }),
            v.object({ status: v.literal('sent'), at: v.number() }),
            v.object({
                status: v.literal('failed'),
                at: v.number(),
                error: v.string(),
            })
        ),
    }).index('by_organizationId', ['organizationId']),
}
