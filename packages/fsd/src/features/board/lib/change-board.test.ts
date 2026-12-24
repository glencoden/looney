import { expect, test } from 'vitest'
import type { BoardContent, Lip, LipId } from '../model/board'
import { withLipInQueue, withLipLive, withLipMoved } from './change-board'

const id = (name: string) => name as LipId
const lip = (name: string) => ({ _id: id(name), liveAt: null }) as Lip

const board = {
    live: lip('l'),
    upNext: [lip('u')],
    waiting: [lip('a'), lip('b'), lip('c')],
} as BoardContent

const shown = ({ live, upNext, waiting }: BoardContent) =>
    [live ? [live] : [], upNext, waiting]
        .map((lips) => lips.map(({ _id }) => _id).join(''))
        .join('|')

test.each([
    ['c', 'waiting', 'a', 'l|u|cab'],
    ['a', 'waiting', null, 'l|u|bca'],
    ['a', 'waiting', 'gone', 'l|u|abc'],
    ['b', 'up-next', 'u', 'l|bu|ac'],
    ['b', 'up-next', 'gone', 'l|ub|ac'],
    ['l', 'waiting', 'b', '|u|albc'],
    ['gone', 'waiting', 'b', 'l|u|abc'],
] as const)('moves %s to %s before %s', (moved, to, before, expected) => {
    expect(
        shown(withLipMoved(board, id(moved), to, before && id(before)))
    ).toBe(expected)
})

test('calls a lip live in place of the one before', () => {
    const called = withLipLive(board, id('b'), 5)

    expect(shown(called)).toBe('b|u|ac')
    expect(called.live?.liveAt).toBe(5)
})

test('calling the live lip changes nothing', () => {
    expect(withLipLive(board, id('l'), 5)).toBe(board)
})

test('brings a withdrawn lip back once, however often it is told', () => {
    const back = withLipInQueue(board, lip('x'), 'waiting', id('b'))

    expect(shown(back)).toBe('l|u|axbc')
    expect(shown(withLipInQueue(back, lip('x'), 'waiting', id('b')))).toBe(
        'l|u|axbc'
    )
})
