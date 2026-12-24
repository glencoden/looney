import { expect, test } from 'vitest'
import { layOutColumns, type Block, type Placement } from './column-layout'

const block = (rows: number): Block => ({
    heading: { first: 20, repeated: 20 },
    rows: Array.from({ length: rows }, () => 10),
})

/** Each column as `block:rows`, with `~` where a block goes on. */
function columnsOf(placements: Placement[]) {
    const columns = new Map<string, string>()

    for (const { page, column, block, item } of placements) {
        const key = `${page}.${column}`
        const text = columns.get(key) ?? ''

        columns.set(
            key,
            'row' in item
                ? `${text}.`
                : `${text}${item.heading === 'repeated' ? '~' : ''}${block}`
        )
    }

    return Object.fromEntries(columns)
}

const layOut = (blocks: Block[], first = 100, others = 100) =>
    layOutColumns(blocks, {
        columns: 2,
        gap: 10,
        heightOf: (page) => (page === 0 ? first : others),
    })

test('levels the columns of a page that is not full', () => {
    expect(columnsOf(layOut([block(2), block(2)]))).toEqual({
        '0.0': '0..',
        '0.1': '1..',
    })
})

test('moves a short genre on as a whole', () => {
    expect(columnsOf(layOut([block(5), block(3), block(6)]))).toEqual({
        '0.0': '0.....',
        '0.1': '1...',
        '1.0': '2......',
    })
})

test('repeats the heading of a genre that goes on in another column', () => {
    expect(columnsOf(layOut([block(14)]))).toEqual({
        '0.0': '0.......',
        '0.1': '~0.......',
    })
})

test('never leaves the last song alone in a column', () => {
    expect(columnsOf(layOut([block(17)]))).toEqual({
        '0.0': '0........',
        '0.1': '~0.......',
        '1.0': '~0..',
    })
})

test('uses the height each page has', () => {
    const placements = layOut([block(40)], 60, 100)

    for (const { page, y } of placements) {
        expect(y + 10).toBeLessThanOrEqual(page === 0 ? 60 : 100)
    }
    expect(placements.filter(({ item }) => 'row' in item)).toHaveLength(40)
})

test('an empty setlist takes no place', () => {
    expect(layOut([])).toEqual([])
})
