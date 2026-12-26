import { expect, test } from 'vitest'
import { groupBySitting, type HistoryEntry } from './sitting'

const MINUTE = 60_000

test('one person’s changes stand together until they pause', () => {
    const entry = (_id: string, minute: number, person: string) =>
        ({
            _id,
            at: minute * MINUTE,
            actor: { kind: 'member', person: { _id: person } },
        }) as unknown as HistoryEntry

    expect(
        groupBySitting([
            entry('e', 60, 'ada'),
            entry('d', 52, 'ada'),
            entry('c', 51, 'max'),
            entry('b', 50, 'ada'),
            entry('a', 40, 'ada'),
        ]).map((group) => group.map(({ _id }) => _id).join(''))
    ).toEqual(['ed', 'c', 'b', 'a'])
})
