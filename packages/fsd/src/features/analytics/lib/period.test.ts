import { expect, test } from 'vitest'
import { instantsOf, periodChoices } from './period'

test('the last day of a period belongs to it', () => {
    expect(instantsOf({ from: '2026-12-11', to: '2026-12-11' })).toEqual({
        from: Date.parse('2026-12-10T23:00Z'),
        until: Date.parse('2026-12-11T23:00Z'),
    })
    expect(instantsOf({ from: null, to: null })).toEqual({
        from: null,
        until: null,
    })
})

test('ninety days are counted with today', () => {
    expect(
        periodChoices('2027-03-31').find(({ value }) => value === 'quarter')
    ).toMatchObject({ from: '2027-01-01', to: null })
})
