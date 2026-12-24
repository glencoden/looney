import { expect, test } from 'vitest'
import { moveBefore } from './move-before'

test.each([
    ['c', 'a', 'cabd'],
    ['a', 'd', 'bcad'],
    ['a', null, 'bcda'],
    ['a', 'a', 'abcd'],
    ['a', 'gone', 'abcd'],
    ['gone', 'a', 'abcd'],
])('moves %s before %s', (moved, anchor, expected) => {
    expect(moveBefore(['a', 'b', 'c', 'd'], moved, anchor).join('')).toBe(
        expected
    )
})
