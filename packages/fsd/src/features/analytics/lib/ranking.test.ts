import { expect, test } from 'vitest'
import { rankBy, tallyByGenre } from './ranking'
import type { RankMeasure } from './view'

const entry = (
    name: string,
    [sung, noShow, notCalled, withdrawn]: [number, number, number, number]
) => ({ name, genre: 'Pop', lips: { sung, noShow, notCalled, withdrawn } })

const entries = [
    entry('taken back', [0, 0, 0, 2]),
    entry('once', [1, 0, 0, 0]),
    entry('often', [3, 1, 4, 0]),
    entry('always', [2, 0, 0, 0]),
]

const names = (sort: RankMeasure, isAscending: boolean) =>
    rankBy(entries, sort, isAscending).map(({ name }) => name)

test('ranks by a measure in both directions', () => {
    expect(names('sign-ups', false)).toEqual([
        'often',
        'always',
        'once',
        'taken back',
    ])
    expect(names('not-called', false)[0]).toBe('often')
    expect(names('sign-ups', true)[0]).toBe('taken back')
})

test('equal shares go by sign-ups, and a song without any goes last', () => {
    expect(names('ratio', false)).toEqual([
        'always',
        'once',
        'often',
        'taken back',
    ])
    expect(names('ratio', true)).toEqual([
        'often',
        'always',
        'once',
        'taken back',
    ])
})

test('adds up the songs of a genre', () => {
    expect(tallyByGenre(entries)).toEqual([
        {
            genre: 'Pop',
            songs: 4,
            lips: { sung: 6, noShow: 1, notCalled: 4, withdrawn: 2 },
        },
    ])
})
