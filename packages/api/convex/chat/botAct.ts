import type { BandChatCall } from '@looney/ai'
import { v, type Infer } from 'convex/values'
import type { BandChatRefs } from './bandChatModel'

const optionalText = v.optional(v.string())

const texts = {
    location: optionalText,
    locationUrl: optionalText,
    link: optionalText,
    contactPerson: optionalText,
    fee: optionalText,
    description: optionalText,
    publicNote: optionalText,
}

const duty = v.optional(v.boolean())

const slotSettings = {
    slotDefinitionId: v.id('slot_definition'),
    userId: v.optional(v.union(v.id('user'), v.null())),
    note: optionalText,
    carryThere: duty,
    setup: duty,
    carryBack: duty,
}

const eventId = v.id('event')
const scheduleItemId = v.id('event_schedule_item')
const beforeItemId = v.union(scheduleItemId, v.null())
const item = { time: v.string(), label: v.string() }

/**
 * All the bot can do. It can neither cancel nor delete an event, nor list one
 * on the website.
 */
export const botAct = v.union(
    v.object({
        kind: v.literal('set-event-fields'),
        eventId,
        fields: v.object({ title: optionalText, date: optionalText, ...texts }),
    }),
    v.object({
        kind: v.literal('add-schedule-item'),
        eventId,
        beforeItemId,
        ...item,
    }),
    v.object({
        kind: v.literal('edit-schedule-item'),
        scheduleItemId,
        time: optionalText,
        label: optionalText,
    }),
    v.object({
        kind: v.literal('move-schedule-item'),
        scheduleItemId,
        beforeItemId,
    }),
    v.object({ kind: v.literal('remove-schedule-item'), scheduleItemId }),
    v.object({
        kind: v.literal('set-lineup-slot'),
        eventId,
        ...slotSettings,
    }),
    v.object({
        kind: v.literal('create-event'),
        fields: v.object({ title: v.string(), date: v.string(), ...texts }),
        schedule: v.array(v.object(item)),
        lineup: v.array(v.object(slotSettings)),
    })
)

export type BotAct = Infer<typeof botAct>

type SlotSettings = NonNullable<
    Extract<BandChatCall, { tool: 'createEvent' }>['input']['lineup']
>[number]

function find<Row>(rows: [string, Row][], what: string, ref: string): Row {
    const row = rows.find(([known]) => known === ref)

    if (!row) {
        throw new Error(`There is no ${what} "${ref}"`)
    }

    return row[1]
}

/** Puts the rows in the place of their references. Throws for an unknown one. */
export function resolveCall(
    { tool, input }: BandChatCall,
    refs: BandChatRefs
): BotAct {
    const itemOf = (ref: string) => find(refs.items, 'schedule item', ref)
    const itemOrEnd = (ref: string | null) =>
        ref === null ? null : itemOf(ref)
    const eventOf = (ref: string) => find(refs.events, 'event', ref)

    function slotOf({
        slot,
        member,
        note,
        carryThere,
        setup,
        carryBack,
    }: SlotSettings) {
        return {
            slotDefinitionId: find(refs.slots, 'slot', slot),
            userId:
                member === undefined || member === null
                    ? member
                    : find(refs.members, 'member', member),
            note,
            carryThere,
            setup,
            carryBack,
        }
    }

    switch (tool) {
        case 'setEventFields': {
            const { event, messages: _, reason: __, ...fields } = input

            return { kind: 'set-event-fields', eventId: eventOf(event), fields }
        }
        case 'addScheduleItem':
            return {
                kind: 'add-schedule-item',
                eventId: eventOf(input.event),
                beforeItemId: itemOrEnd(input.before),
                time: input.time,
                label: input.label,
            }
        case 'editScheduleItem':
            return {
                kind: 'edit-schedule-item',
                scheduleItemId: itemOf(input.item),
                time: input.time,
                label: input.label,
            }
        case 'moveScheduleItem':
            return {
                kind: 'move-schedule-item',
                scheduleItemId: itemOf(input.item),
                beforeItemId: itemOrEnd(input.before),
            }
        case 'removeScheduleItem':
            return {
                kind: 'remove-schedule-item',
                scheduleItemId: itemOf(input.item),
            }
        case 'setLineupSlot':
            return {
                kind: 'set-lineup-slot',
                eventId: eventOf(input.event),
                ...slotOf(input),
            }
        case 'createEvent': {
            const {
                schedule = [],
                lineup = [],
                messages: _,
                reason: __,
                ...fields
            } = input

            return {
                kind: 'create-event',
                fields,
                schedule,
                lineup: lineup.map(slotOf),
            }
        }
    }
}
