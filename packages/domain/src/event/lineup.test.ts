import { expect, test } from 'vitest'
import { isSlotOpen, lineupOn } from './lineup'

test('an archived slot definition stays at the events before that day', () => {
    const drums = { definitionArchivedOn: null, person: null }
    const keys = { definitionArchivedOn: '2027-03-10', person: null }

    expect(lineupOn('2027-03-09', [drums, keys])).toEqual([drums, keys])
    expect(lineupOn('2027-03-10', [drums, keys])).toEqual([drums])
    expect(lineupOn('2027-05-01', [drums, keys])).toEqual([drums])
})

test('a slot is open without a person and after they left', () => {
    expect(isSlotOpen({ person: null })).toBe(true)
    expect(isSlotOpen({ person: { isMember: false } })).toBe(true)
    expect(isSlotOpen({ person: { isMember: true } })).toBe(false)
})
