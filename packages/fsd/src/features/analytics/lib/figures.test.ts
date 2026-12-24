import { expect, test } from 'vitest'
import { axisTicks, minutesLabel, percentLabel } from './figures'

test.each([
    [0, '0 min'],
    [35, '35 min'],
    [59.6, '1 h'],
    [120, '2 h'],
    [125, '2 h 5 min'],
])('%d minutes read %s', (minutes, text) => {
    expect(minutesLabel(minutes * 60 * 1000)).toBe(text)
})

test('a share of nothing is no share', () => {
    expect(percentLabel(null)).toBe('–')
    expect(percentLabel(0.534)).toBe('53%')
})

test.each([
    [7.3, false, [0, 2, 4, 6, 8]],
    [1, true, [0, 1]],
    [3, true, [0, 1, 2, 3]],
    [84, true, [0, 50, 100]],
    [0.4, false, [0, 0.1, 0.2, 0.3, 0.4]],
])('an axis to %d', (max, isWhole, ticks) => {
    expect(axisTicks(max, isWhole)).toEqual(ticks)
})
