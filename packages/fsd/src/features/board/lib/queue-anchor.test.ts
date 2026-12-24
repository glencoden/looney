import { expect, test } from 'vitest'
import { anchorAt } from './queue-anchor'

const queue = [...'abcdef']

test.each([
    ['f', 0, 'a'],
    ['a', 2, 'd'],
    ['a', 5, null],
    ['a', 9, null],
    ['x', 6, null],
    ['x', 3, 'd'],
])('without a search, %s at %i stands before %s', (moved, index, before) => {
    expect(anchorAt(queue, queue, moved, index)).toBe(before)
})

test.each([
    ['e', 0, 'b'],
    ['e', 1, 'c'],
    ['b', 1, 'f'],
    ['x', 1, 'c'],
    ['x', 2, 'f'],
])('with b and e shown, %s at %i stands before %s', (moved, index, before) => {
    expect(anchorAt(queue, ['b', 'e'], moved, index)).toBe(before)
})

test('goes last where the search shows nothing', () => {
    expect(anchorAt(queue, [], 'x', 0)).toBeNull()
})
