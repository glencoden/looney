import { expect, test } from 'vitest'
import { endPosition, placeInQueue, type Placed } from './queue'

const queue = [...'abcd'].map((key, index) => ({ key, position: index + 1 }))

function apply(from: Placed<string>[], moved: string, anchor: string | null) {
    const next = new Map(from.map(({ key, position }) => [key, position]))

    for (const { key, position } of placeInQueue(from, moved, anchor)) {
        next.set(key, position)
    }

    return [...next]
        .map(([key, position]) => ({ key, position }))
        .sort((a, b) => a.position - b.position)
}

const orderOf = (placed: Placed<string>[]) =>
    placed.map(({ key }) => key).join('')

test.each([
    ['c', 'a', 'cabd'],
    ['a', 'd', 'bcad'],
    ['a', null, 'bcda'],
    ['a', 'a', 'abcd'],
    ['a', 'gone', 'abcd'],
    ['new', 'a', 'newabcd'],
    ['new', 'c', 'abnewcd'],
    ['new', null, 'abcdnew'],
    ['new', 'gone', 'abcdnew'],
])('puts %s before %s', (moved, anchor, expected) => {
    expect(orderOf(apply(queue, moved, anchor))).toBe(expected)
})

test('goes into an empty queue', () => {
    expect(placeInQueue([], 'a', null)).toEqual([{ key: 'a', position: 1 }])
})

test('moves one lip without touching the others', () => {
    expect(placeInQueue(queue, 'd', 'b')).toEqual([{ key: 'd', position: 1.5 }])
})

test('keeps its order when the room between two lips runs out', () => {
    let placed = queue

    for (let count = 0; count < 200; count += 1) {
        const second = placed[1]!.key

        placed = apply(placed, placed[2]!.key, second)

        expect(placed[2]!.key).toBe(second)
        expect(new Set(placed.map(({ position }) => position)).size).toBe(4)
    }
})

test('renumbers lips that share a position', () => {
    const tied = [...'abc'].map((key) => ({ key, position: 1 }))

    expect(orderOf(apply(tied, 'c', 'b'))).toBe('acb')
})

test('the end comes after every lip', () => {
    expect(endPosition(undefined)).toBe(1)
    expect(endPosition(2.5)).toBe(3)
    expect(endPosition(-3)).toBe(-2)
})
