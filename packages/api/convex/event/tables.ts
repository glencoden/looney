import { defineTable } from 'convex/server'
import { v } from 'convex/values'

export const eventTables = {
    // A text nobody has filled in is empty.
    event: defineTable({
        organizationId: v.id('organization'),
        title: v.string(),
        /** A calendar day. */
        date: v.string(),
        location: v.string(),
        locationUrl: v.string(),
        /** To the venue or the agency. */
        link: v.string(),
        contactPerson: v.string(),
        fee: v.string(),
        description: v.string(),
        isPublic: v.boolean(),
        /** Shown on the website while the event is public. */
        publicNote: v.string(),
        cancelledAt: v.optional(v.number()),
    })
        .index('by_organizationId_and_date', ['organizationId', 'date'])
        .index('by_organizationId_and_isPublic_and_date', [
            'organizationId',
            'isPublic',
            'date',
        ]),

    event_schedule_item: defineTable({
        organizationId: v.id('organization'),
        eventId: v.id('event'),
        position: v.number(),
        time: v.string(),
        label: v.string(),
    }).index('by_eventId_and_position', ['eventId', 'position']),

    event_lineup_slot: defineTable({
        organizationId: v.id('organization'),
        eventId: v.id('event'),
        slotDefinitionId: v.id('slot_definition'),
        userId: v.optional(v.id('user')),
        note: v.string(),
        carryThere: v.boolean(),
        setup: v.boolean(),
        carryBack: v.boolean(),
    })
        .index('by_eventId_and_slotDefinitionId', [
            'eventId',
            'slotDefinitionId',
        ])
        .index('by_userId', ['userId']),
}
