import type { EventTextField, EventWebAddressField } from './event'
import type { Duty } from './lineup'

/** The fields of an event whose value is a text, its day among them. */
export const EVENT_VALUE_FIELDS = [
    'title',
    'date',
    'location',
    'locationUrl',
    'link',
    'contactPerson',
    'fee',
    'description',
    'publicNote',
] as const satisfies (EventTextField | EventWebAddressField | 'date')[]

export type EventValueField = (typeof EVENT_VALUE_FIELDS)[number]

/** Why an event changed without a member or the bot. */
export const SYSTEM_CHANGE_REASONS = [
    /** The state of an event that is older than its log. */
    'baseline',
    'account-deleted',
    'command-line',
] as const

export type EventFields = Record<EventValueField, string> & {
    isPublic: boolean
}

export type ScheduleItemContent = { time: string; label: string }

/** Everything an event is at one moment, apart from what others attach to it. */
export type EventSnapshot = {
    fields: EventFields
    cancelledAt: number | null
    deletedAt: number | null
    /** In the event's order. */
    schedule: ({ itemId: string } & ScheduleItemContent)[]
    lineup: ({
        slotId: string
        slotDefinitionId: string
        userId: string | null
        note: string
    } & Record<Duty, boolean>)[]
}

type SlotKey = { slotId: string; slotDefinitionId: string }

/**
 * One change to one event. It carries what was there before, so that nothing a
 * change replaced or took away is lost. `position` counts from 0 in the
 * schedule as it was at that moment.
 */
export type EventChange =
    | {
          kind: 'created'
          fields: EventFields
          cancelledAt: number | null
          schedule: EventSnapshot['schedule']
          lineup: EventSnapshot['lineup']
      }
    | {
          kind: 'field-set'
          field: EventValueField
          before: string
          after: string
      }
    | { kind: 'listing-set'; before: boolean; after: boolean }
    | { kind: 'cancelled' }
    | { kind: 'reinstated'; cancelledAt: number }
    | { kind: 'deleted'; sessionIds: string[] }
    | ({
          kind: 'item-added'
          itemId: string
          position: number
      } & ScheduleItemContent)
    | {
          kind: 'item-edited'
          itemId: string
          before: ScheduleItemContent
          after: ScheduleItemContent
      }
    | {
          kind: 'item-moved'
          itemId: string
          label: string
          before: number
          after: number
      }
    | ({
          kind: 'item-removed'
          itemId: string
          position: number
      } & ScheduleItemContent)
    | ({ kind: 'slot-added' } & SlotKey)
    | ({
          kind: 'slot-member-set'
          before: string | null
          after: string | null
      } & SlotKey)
    | ({ kind: 'slot-note-set'; before: string; after: string } & SlotKey)
    | ({
          kind: 'slot-duty-set'
          duty: Duty
          before: boolean
          after: boolean
      } & SlotKey)

type LoggedChange = { at: number; change: EventChange }

function expectSame(what: string, found: unknown, logged: unknown) {
    if (JSON.stringify(found) !== JSON.stringify(logged)) {
        throw new Error(
            `${what} was ${JSON.stringify(found)}, but the log says ${JSON.stringify(logged)}`
        )
    }
}

/** In one order of keys, since the database gives them in its own. */
function contentOf({ time, label }: ScheduleItemContent): ScheduleItemContent {
    return { time, label }
}

function inserted<Item>(items: Item[], position: number, item: Item): Item[] {
    return [...items.slice(0, position), item, ...items.slice(position)]
}

function without<Item>(items: Item[], position: number): Item[] {
    return items.filter((_, index) => index !== position)
}

function indexOfItem({ schedule }: EventSnapshot, itemId: string): number {
    const index = schedule.findIndex((item) => item.itemId === itemId)

    if (index === -1) {
        throw new Error(`The log names schedule item ${itemId}, which is gone`)
    }

    return index
}

function withSlot(
    event: EventSnapshot,
    slotId: string,
    change: (
        slot: EventSnapshot['lineup'][number]
    ) => EventSnapshot['lineup'][number]
): EventSnapshot {
    if (!event.lineup.some((slot) => slot.slotId === slotId)) {
        throw new Error(`The log names lineup slot ${slotId}, which is gone`)
    }

    return {
        ...event,
        lineup: event.lineup.map((slot) =>
            slot.slotId === slotId ? change(slot) : slot
        ),
    }
}

function applyTo(
    event: EventSnapshot,
    { at, change }: LoggedChange
): EventSnapshot {
    switch (change.kind) {
        case 'created':
            throw new Error('An event is created once')
        case 'field-set':
            expectSame(change.field, event.fields[change.field], change.before)

            return {
                ...event,
                fields: { ...event.fields, [change.field]: change.after },
            }
        case 'listing-set':
            expectSame('isPublic', event.fields.isPublic, change.before)

            return {
                ...event,
                fields: { ...event.fields, isPublic: change.after },
            }
        case 'cancelled':
            expectSame('cancelledAt', event.cancelledAt, null)

            return { ...event, cancelledAt: at }
        case 'reinstated':
            expectSame('cancelledAt', event.cancelledAt, change.cancelledAt)

            return { ...event, cancelledAt: null }
        case 'deleted':
            expectSame('deletedAt', event.deletedAt, null)

            return { ...event, deletedAt: at }
        case 'item-added': {
            const { itemId, position } = change

            return {
                ...event,
                schedule: inserted(event.schedule, position, {
                    itemId,
                    ...contentOf(change),
                }),
            }
        }
        case 'item-edited': {
            const { itemId, before, after } = change
            const index = indexOfItem(event, itemId)

            expectSame(
                itemId,
                contentOf(event.schedule[index]!),
                contentOf(before)
            )

            return {
                ...event,
                schedule: inserted(without(event.schedule, index), index, {
                    itemId,
                    ...after,
                }),
            }
        }
        case 'item-moved': {
            const index = indexOfItem(event, change.itemId)

            expectSame(change.itemId, index, change.before)

            return {
                ...event,
                schedule: inserted(
                    without(event.schedule, index),
                    change.after,
                    event.schedule[index]!
                ),
            }
        }
        case 'item-removed': {
            const index = indexOfItem(event, change.itemId)

            expectSame(change.itemId, index, change.position)
            expectSame(
                change.itemId,
                contentOf(event.schedule[index]!),
                contentOf(change)
            )

            return { ...event, schedule: without(event.schedule, index) }
        }
        case 'slot-added': {
            const { slotId, slotDefinitionId } = change

            return {
                ...event,
                lineup: [...event.lineup, emptySlot(slotId, slotDefinitionId)],
            }
        }
        case 'slot-member-set':
            return withSlot(event, change.slotId, (slot) => {
                expectSame(change.slotId, slot.userId, change.before)

                return { ...slot, userId: change.after }
            })
        case 'slot-note-set':
            return withSlot(event, change.slotId, (slot) => {
                expectSame(change.slotId, slot.note, change.before)

                return { ...slot, note: change.after }
            })
        case 'slot-duty-set':
            return withSlot(event, change.slotId, (slot) => {
                expectSame(change.slotId, slot[change.duty], change.before)

                return { ...slot, [change.duty]: change.after }
            })
    }
}

export function emptySlot<SlotId extends string, DefinitionId extends string>(
    slotId: SlotId,
    slotDefinitionId: DefinitionId
) {
    return {
        slotId,
        slotDefinitionId,
        userId: null,
        note: '',
        carryThere: false,
        setup: false,
        carryBack: false,
    }
}

/**
 * The event its log leads to. Throws where an entry does not fit what the ones
 * ahead of it add up to, which means that a write went past the log.
 */
export function replayEvent(log: readonly LoggedChange[]): EventSnapshot {
    const [first, ...rest] = log

    if (first?.change.kind !== 'created') {
        throw new Error('The log does not begin with the creation of the event')
    }

    const { fields, cancelledAt, schedule, lineup } = first.change

    return rest.reduce(applyTo, {
        fields,
        cancelledAt,
        deletedAt: null,
        schedule,
        lineup,
    })
}

/** Independent of the order of keys and of the lineup, which has none. */
function canonical({ lineup, schedule, ...event }: EventSnapshot): string {
    const sorted = (value: object) =>
        Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1))

    return JSON.stringify([
        sorted(event.fields),
        event.cancelledAt,
        event.deletedAt,
        schedule.map(sorted),
        [...lineup]
            .sort((a, b) => (a.slotId < b.slotId ? -1 : 1))
            .map((slot) => sorted(slot)),
    ])
}

/** Null when the log leads to the event as it stands, else what is wrong. */
export function findLogMismatch(
    log: readonly LoggedChange[],
    event: EventSnapshot
): string | null {
    try {
        const replayed = canonical(replayEvent(log))
        const found = canonical(event)

        return replayed === found
            ? null
            : `The log leads to ${replayed}, but the event is ${found}`
    } catch (error) {
        return error instanceof Error ? error.message : String(error)
    }
}
