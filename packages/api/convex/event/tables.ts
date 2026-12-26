import {
    DUTIES,
    EVENT_VALUE_FIELDS,
    SYSTEM_CHANGE_REASONS,
} from '@looney/domain/event'
import { defineTable } from 'convex/server'
import { v } from 'convex/values'

const eventTexts = {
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
    /** Shown on the website while the event is public. */
    publicNote: v.string(),
}

const eventFields = { ...eventTexts, isPublic: v.boolean() }

const itemContent = { time: v.string(), label: v.string() }

const duties = {
    carryThere: v.boolean(),
    setup: v.boolean(),
    carryBack: v.boolean(),
}

const itemId = v.id('event_schedule_item')

const slotKey = {
    slotId: v.id('event_lineup_slot'),
    slotDefinitionId: v.id('slot_definition'),
}

const userIdOrNull = v.union(v.id('user'), v.null())

/** `EventChange` of the domain, with the ids of the rows. */
export const eventChange = v.union(
    v.object({
        kind: v.literal('created'),
        fields: v.object(eventFields),
        cancelledAt: v.union(v.number(), v.null()),
        schedule: v.array(v.object({ itemId, ...itemContent })),
        lineup: v.array(
            v.object({
                ...slotKey,
                userId: userIdOrNull,
                note: v.string(),
                ...duties,
            })
        ),
    }),
    v.object({
        kind: v.literal('field-set'),
        field: v.union(...EVENT_VALUE_FIELDS.map((field) => v.literal(field))),
        before: v.string(),
        after: v.string(),
    }),
    v.object({
        kind: v.literal('listing-set'),
        before: v.boolean(),
        after: v.boolean(),
    }),
    v.object({ kind: v.literal('cancelled') }),
    v.object({ kind: v.literal('reinstated'), cancelledAt: v.number() }),
    v.object({
        kind: v.literal('deleted'),
        /** The sessions attached until then. */
        sessionIds: v.array(v.id('session')),
    }),
    v.object({
        kind: v.literal('item-added'),
        itemId,
        position: v.number(),
        ...itemContent,
    }),
    v.object({
        kind: v.literal('item-edited'),
        itemId,
        before: v.object(itemContent),
        after: v.object(itemContent),
    }),
    v.object({
        kind: v.literal('item-moved'),
        itemId,
        label: v.string(),
        before: v.number(),
        after: v.number(),
    }),
    v.object({
        kind: v.literal('item-removed'),
        itemId,
        position: v.number(),
        ...itemContent,
    }),
    v.object({ kind: v.literal('slot-added'), ...slotKey }),
    v.object({
        kind: v.literal('slot-member-set'),
        ...slotKey,
        before: userIdOrNull,
        after: userIdOrNull,
    }),
    v.object({
        kind: v.literal('slot-note-set'),
        ...slotKey,
        before: v.string(),
        after: v.string(),
    }),
    v.object({
        kind: v.literal('slot-duty-set'),
        ...slotKey,
        duty: v.union(...DUTIES.map((duty) => v.literal(duty))),
        before: v.boolean(),
        after: v.boolean(),
    })
)

export const eventActor = v.union(
    v.object({ kind: v.literal('member'), userId: v.id('user') }),
    v.object({
        kind: v.literal('bot'),
        botTurnId: v.id('chat_bot_turn'),
        /** The messages the bot gave as its grounds. */
        chatMessageIds: v.array(v.id('chat_message')),
        reason: v.string(),
    }),
    v.object({
        kind: v.literal('system'),
        reason: v.union(
            ...SYSTEM_CHANGE_REASONS.map((reason) => v.literal(reason))
        ),
    })
)

// Only `eventLedger.ts` writes these tables.
export const eventTables = {
    // A text nobody has filled in is empty.
    event: defineTable({
        organizationId: v.id('organization'),
        ...eventFields,
        cancelledAt: v.optional(v.number()),
        /** The row, its schedule and its lineup stay. */
        deletedAt: v.optional(v.number()),
    })
        .index('by_organizationId_and_deletedAt_and_date', [
            'organizationId',
            'deletedAt',
            'date',
        ])
        .index('by_organizationId_and_isPublic_and_deletedAt_and_date', [
            'organizationId',
            'isPublic',
            'deletedAt',
            'date',
        ]),

    event_schedule_item: defineTable({
        organizationId: v.id('organization'),
        eventId: v.id('event'),
        position: v.number(),
        ...itemContent,
    }).index('by_eventId_and_position', ['eventId', 'position']),

    event_lineup_slot: defineTable({
        organizationId: v.id('organization'),
        eventId: v.id('event'),
        slotDefinitionId: v.id('slot_definition'),
        userId: v.optional(v.id('user')),
        note: v.string(),
        ...duties,
    })
        .index('by_eventId_and_slotDefinitionId', [
            'eventId',
            'slotDefinitionId',
        ])
        .index('by_userId', ['userId']),

    // Append-only. The three tables above are what an event's changes add up
    // to, in the order they were written.
    event_change: defineTable({
        organizationId: v.id('organization'),
        eventId: v.id('event'),
        at: v.number(),
        actor: eventActor,
        change: eventChange,
    })
        .index('by_eventId', ['eventId'])
        .index('by_botTurnId', ['actor.botTurnId']),
}
