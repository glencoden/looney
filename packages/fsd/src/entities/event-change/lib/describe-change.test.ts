import { expect, test } from 'vitest'
import { describeChange, type EventChangeView } from './describe-change'

const CASES: [EventChangeView, object][] = [
    [
        { kind: 'created', title: 'Fest', date: '2027-06-05', location: '' },
        { what: 'Event created', after: 'Fest · Sat, 5 Jun 2027' },
    ],
    [
        {
            kind: 'field-set',
            field: 'date',
            before: '2027-06-05',
            after: '2027-06-06',
        },
        { what: 'Date', before: 'Sat, 5 Jun 2027', after: 'Sun, 6 Jun 2027' },
    ],
    [
        { kind: 'field-set', field: 'fee', before: '800', after: '' },
        { what: 'Fee', before: '800', after: undefined },
    ],
    [
        { kind: 'item-removed', time: '17:00', label: 'Soundcheck' },
        { what: 'Schedule', before: '17:00 Soundcheck' },
    ],
    [
        { kind: 'item-moved', label: 'Dinner', before: 2, after: 10 },
        { what: 'Schedule, place of Dinner', before: '3rd', after: '11th' },
    ],
    [
        { kind: 'slot-member-set', slot: 'Bass', before: 'Ada', after: null },
        { what: 'Bass', before: 'Ada', after: 'Open' },
    ],
    [
        {
            kind: 'slot-duty-set',
            slot: 'Bass',
            duty: 'carryBack',
            after: false,
        },
        { what: 'Bass', before: 'carry back' },
    ],
]

test.each(CASES)('%o', (change, description) => {
    expect(describeChange(change)).toEqual(description)
})
