import { expect, test } from 'vitest'
import { fill } from './content'
import { splitEvents } from './events'
import { LETTERING } from './lettering'
import { mixTiles } from './tiles'

test('events part at today, the next and the latest first', () => {
    const on = (date: string) => ({ date })

    expect(
        splitEvents(
            [
                '2027-03-01',
                '2026-11-01',
                '2026-12-24',
                '2026-12-01',
                '2026-10-01',
                '2026-09-01',
            ].map(on),
            '2026-12-24'
        )
    ).toEqual({
        upcoming: [on('2026-12-24'), on('2027-03-01')],
        past: [on('2026-12-01'), on('2026-11-01'), on('2026-10-01')],
    })
})

test('the tiles keep the logos in order and spell the lettering among them', () => {
    for (const count of [1, 4, 5, 6, 8, 23, 24, 31, 40]) {
        const tiles = mixTiles(
            Array.from({ length: count }, (_, index) => index)
        )
        const references = tiles.flatMap((tile) =>
            tile.kind === 'reference' ? tile.reference : []
        )
        const glyphs = tiles.flatMap((tile) =>
            tile.kind === 'glyph' ? tile.glyph : []
        )

        expect(references, `${count}`).toEqual(
            Array.from({ length: count }, (_, index) => index)
        )
        expect(tiles.length % 8, `${count}`).toBe(0)
        expect(glyphs.length, `${count}`).toBeGreaterThanOrEqual(4)
        expect(glyphs, `${count}`).toEqual(
            glyphs.map((_, index) => LETTERING[index % LETTERING.length])
        )
    }

    expect(mixTiles([])).toEqual([])
})

test('23 logos take all nine characters, none beside another', () => {
    const kinds = mixTiles(Array.from({ length: 23 }, () => null)).map(
        ({ kind }) => (kind === 'glyph' ? 'x' : '.')
    )

    expect(kinds.join('')).toBe('..x.x..x....x..x.x.....x.x..x...')
})

test('a text takes the values it names and leaves the rest', () => {
    expect(fill('{count} Songs for {name}', { count: 91 })).toBe(
        '91 Songs for {name}'
    )
})
