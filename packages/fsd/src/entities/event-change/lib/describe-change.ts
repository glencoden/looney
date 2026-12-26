import type { api } from '@looney/api/convex'
import type { Duty, EventValueField } from '@looney/domain/event'
import type { FunctionReturnType } from 'convex/server'
import { formatDay } from '../../../shared/calendar'

export type EventChangeView = FunctionReturnType<
    typeof api.event.eventLog.list
>['page'][number]['change']

export const DUTY_LABEL: Record<Duty, string> = {
    carryThere: 'Carry there',
    setup: 'Setup',
    carryBack: 'Carry back',
}

const FIELD_LABEL: Record<EventValueField, string> = {
    title: 'Title',
    date: 'Date',
    location: 'Location',
    locationUrl: 'Location link',
    link: 'Venue or agency link',
    contactPerson: 'Contact person',
    fee: 'Fee',
    description: 'Description',
    publicNote: 'Note for visitors',
}

const dayOf = (date: string) =>
    formatDay(date, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    })

const itemOf = ({ time, label }: { time: string; label: string }) =>
    time ? `${time} ${label}` : label

const ordinal = new Intl.PluralRules('en-GB', { type: 'ordinal' })
const SUFFIX: Partial<Record<Intl.LDMLPluralRule, string>> = {
    one: 'st',
    two: 'nd',
    few: 'rd',
}

/** `position` counts from 0. */
function placeOf(position: number): string {
    const place = position + 1

    return `${place}${SUFFIX[ordinal.select(place)] ?? 'th'}`
}

/** `before` and `after` are absent where the change had none, or was empty. */
export type ChangeDescription = {
    what: string
    before?: string
    after?: string
}

export function describeChange(change: EventChangeView): ChangeDescription {
    switch (change.kind) {
        case 'created':
            return {
                what: 'Event created',
                after: [change.title, dayOf(change.date), change.location]
                    .filter(Boolean)
                    .join(' · '),
            }
        case 'field-set': {
            const { field, before, after } = change
            const textOf = (value: string) =>
                field === 'date' ? dayOf(value) : value || undefined

            return {
                what: FIELD_LABEL[field],
                before: textOf(before),
                after: textOf(after),
            }
        }
        case 'listing-set':
            return {
                what: change.after
                    ? 'Listed on the website'
                    : 'Taken off the website',
            }
        case 'cancelled':
            return { what: 'Event cancelled' }
        case 'reinstated':
            return { what: 'Event reinstated' }
        case 'deleted':
            return { what: 'Event deleted' }
        case 'item-added':
            return { what: 'Schedule', after: itemOf(change) }
        case 'item-removed':
            return { what: 'Schedule', before: itemOf(change) }
        case 'item-edited':
            return {
                what: 'Schedule',
                before: itemOf(change.before),
                after: itemOf(change.after),
            }
        case 'item-moved':
            return {
                what: `Schedule, place of ${change.label}`,
                before: placeOf(change.before),
                after: placeOf(change.after),
            }
        case 'slot-added':
            return { what: 'Lineup slot', after: change.slot }
        case 'slot-member-set':
            return {
                what: change.slot,
                before: change.before ?? 'Open',
                after: change.after ?? 'Open',
            }
        case 'slot-note-set':
            return {
                what: `${change.slot}, note`,
                before: change.before || undefined,
                after: change.after || undefined,
            }
        case 'slot-duty-set': {
            const duty = DUTY_LABEL[change.duty].toLowerCase()

            return {
                what: change.slot,
                ...(change.after ? { after: duty } : { before: duty }),
            }
        }
    }
}
