import { expect, test } from 'vitest'
import {
    emptySlot,
    findLogMismatch,
    replayEvent,
    type EventChange,
    type EventSnapshot,
} from './change'

const FIELDS = {
    title: 'Wedding',
    date: '2027-02-01',
    location: '',
    locationUrl: '',
    link: '',
    contactPerson: '',
    fee: '',
    description: '',
    publicNote: '',
    isPublic: false,
}

const DRUMS = { slotId: 'slot-1', slotDefinitionId: 'drums' }

const CREATED: EventChange = {
    kind: 'created',
    fields: FIELDS,
    cancelledAt: null,
    schedule: [],
    lineup: [emptySlot('slot-1', 'drums')],
}

/** The n-th change happens at n, counted from 1. */
const logOf = (...changes: EventChange[]) =>
    changes.map((change, index) => ({ at: index + 1, change }))

const item = (itemId: string, position: number): EventChange => ({
    kind: 'item-added',
    itemId,
    position,
    time: '',
    label: itemId,
})

test('leads from the creation through every kind of change', () => {
    const replayed = replayEvent(
        logOf(
            CREATED,
            {
                kind: 'field-set',
                field: 'fee',
                before: '',
                after: '800',
            },
            { kind: 'listing-set', before: false, after: true },
            item('a', 0),
            item('c', 1),
            item('b', 1),
            {
                kind: 'item-moved',
                itemId: 'c',
                label: 'c',
                before: 2,
                after: 0,
            },
            {
                kind: 'item-edited',
                itemId: 'a',
                before: { label: 'a', time: '' },
                after: { time: '17:00', label: 'Arrive' },
            },
            {
                kind: 'item-removed',
                itemId: 'b',
                position: 2,
                time: '',
                label: 'b',
            },
            { kind: 'slot-added', slotId: 'slot-2', slotDefinitionId: 'bass' },
            { kind: 'slot-member-set', ...DRUMS, before: null, after: 'ada' },
            { kind: 'slot-note-set', ...DRUMS, before: '', after: 'Own kit' },
            {
                kind: 'slot-duty-set',
                ...DRUMS,
                duty: 'setup',
                before: false,
                after: true,
            },
            { kind: 'cancelled' },
            { kind: 'reinstated', cancelledAt: 14 },
            { kind: 'cancelled' },
            { kind: 'deleted', sessionIds: [] }
        )
    )

    expect(replayed).toEqual({
        fields: { ...FIELDS, fee: '800', isPublic: true },
        cancelledAt: 16,
        deletedAt: 17,
        schedule: [
            { itemId: 'c', time: '', label: 'c' },
            { itemId: 'a', time: '17:00', label: 'Arrive' },
        ],
        lineup: [
            {
                ...emptySlot('slot-1', 'drums'),
                userId: 'ada',
                note: 'Own kit',
                setup: true,
            },
            emptySlot('slot-2', 'bass'),
        ],
    } satisfies EventSnapshot)
})

test('finds the write that went past the log', () => {
    const log = logOf(CREATED, item('a', 0))
    const event = replayEvent(log)

    expect(findLogMismatch(log, event)).toBeNull()
    expect(
        findLogMismatch(log, {
            ...event,
            fields: { ...event.fields, fee: '900' },
        })
    ).toContain('900')
    expect(
        findLogMismatch(
            [
                ...log,
                {
                    at: 3,
                    change: {
                        kind: 'field-set',
                        field: 'fee',
                        before: '900',
                        after: '950',
                    },
                },
            ],
            event
        )
    ).toBe('fee was "", but the log says "900"')
    expect(findLogMismatch(log.slice(1), event)).toContain('creation')
})

test('does not mind the order of keys and slots', () => {
    const log = logOf(CREATED, {
        kind: 'slot-added',
        slotId: 'slot-0',
        slotDefinitionId: 'bass',
    })
    const event = replayEvent(log)

    expect(
        findLogMismatch(log, {
            ...event,
            fields: Object.fromEntries(
                Object.entries(event.fields).reverse()
            ) as EventSnapshot['fields'],
            lineup: [...event.lineup].reverse(),
        })
    ).toBeNull()
})
