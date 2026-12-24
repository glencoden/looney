import { expect, test } from 'vitest'
import { adoptGenre } from './genre'
import { compareSetlists } from './setlist'
import { groupByGenre } from './song-order'

test('groups by genre, artist and title, unsorted songs last', () => {
    const song = (genre: string, artist: string, title: string) => ({
        genre,
        artist,
        title,
    })

    expect(
        groupByGenre([
            song('Unknown', 'Abba', 'Waterloo'),
            song('rock', 'Queen', 'B'),
            song('Zydeco', 'X', 'X'),
            song('rock', 'queen', 'A'),
            song('rock', 'Ärzte', 'C'),
        ]).map(({ genre, songs }) => [genre, songs.map(({ title }) => title)])
    ).toEqual([
        ['rock', ['C', 'A', 'B']],
        ['Zydeco', ['X']],
        ['Unknown', ['Waterloo']],
    ])
})

test('a genre typed in another case is the one in use', () => {
    expect(adoptGenre(' pop', ['Rock', 'Pop'])).toBe('Pop')
    expect(adoptGenre('Indie', ['Rock', 'Pop'])).toBe('Indie')
})

test('compares two setlists', () => {
    expect(compareSetlists(['a', 'b', 'c'], ['d', 'c', 'b'])).toEqual({
        onlyFirst: ['a'],
        onlySecond: ['d'],
        both: ['b', 'c'],
    })
})
