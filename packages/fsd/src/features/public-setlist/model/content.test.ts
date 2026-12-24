import { expect, test } from 'vitest'
import { publicSetlistContent } from './content'

const song = (genre: string) => ({
    artist: 'Band',
    title: genre,
    genre,
    isFavorite: false,
})

const genreNames = (...genres: string[]) =>
    publicSetlistContent({
        title: 'Sommer',
        band: 'Band',
        songs: genres.map(song),
    }).genres.map(({ name }) => name)

test('songs without a genre come last, under a heading a customer understands', () => {
    expect(genreNames('Unknown', 'Rock', 'Pop')).toEqual([
        'Pop',
        'Rock',
        'Weitere Songs',
    ])
    expect(genreNames('Unknown')).toEqual(['Songs'])
})
