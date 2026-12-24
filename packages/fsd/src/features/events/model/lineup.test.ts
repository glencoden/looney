import { expect, test } from 'vitest'
import { lineupOf, partOf, type LineupSlot } from './lineup'

const slot = (fields: object) =>
    ({
        _id: 'slot',
        name: 'Drums',
        definitionArchivedAt: null,
        person: null,
        note: '',
        carryThere: false,
        setup: false,
        carryBack: false,
        ...fields,
    }) as LineupSlot

test('says what a person does, slot by slot', () => {
    const person = { _id: 'ada', isMember: true }

    expect(
        partOf(
            [
                slot({ person, carryBack: true, carryThere: true }),
                slot({ name: 'Bass', setup: true }),
                slot({ name: 'Host', person }),
            ],
            'ada'
        )
    ).toEqual(['Drums: carry there, carry back', 'Host'])
})

test('an event after its slot definition was archived does not show the slot', () => {
    const lineup = [
        slot({ definitionArchivedAt: new Date(2027, 2, 10, 12).getTime() }),
    ]

    expect(lineupOf({ date: '2027-03-09', lineup })).toHaveLength(1)
    expect(lineupOf({ date: '2027-03-11', lineup })).toEqual([])
})
