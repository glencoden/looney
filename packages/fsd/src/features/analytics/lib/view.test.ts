import { expect, test } from 'vitest'
import { parseView, searchOf } from './view'

test('the bare address shows all songs by sign-ups', () => {
    expect(parseView('')).toEqual({
        from: null,
        to: null,
        list: 'songs',
        sort: 'sign-ups',
        isAscending: false,
        isRelative: false,
        isWhole: false,
    })
    expect(searchOf(parseView(''))).toBe('')
})

test('a view survives the address', () => {
    const search =
        'from=2026-01-01&to=2026-12-31&list=genres&sort=ratio&order=asc&bars=relative&show=all'

    expect(searchOf(parseView(search))).toBe(search)
})

test('what the address cannot mean is left out', () => {
    expect(searchOf(parseView('from=2026-02-30&to=x&list=y&sort=z'))).toBe('')
})
