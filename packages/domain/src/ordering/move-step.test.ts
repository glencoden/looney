import { expect, test } from 'vitest'
import { moveStep } from './move-step'

const move = (item: string, direction: 'up' | 'down') =>
    moveStep(['a', 'b', 'c'], (candidate) => candidate === item, direction)

test('swaps with the neighbour', () => {
    expect(move('b', 'up')).toEqual(['b', 'a', 'c'])
    expect(move('b', 'down')).toEqual(['a', 'c', 'b'])
})

test('leaves the order alone at the ends and for an unknown item', () => {
    expect(move('a', 'up')).toEqual(['a', 'b', 'c'])
    expect(move('c', 'down')).toEqual(['a', 'b', 'c'])
    expect(move('x', 'up')).toEqual(['a', 'b', 'c'])
    expect(move('x', 'down')).toEqual(['a', 'b', 'c'])
})
