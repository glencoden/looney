import { expect, test } from 'vitest'
import { timeLabel } from './time-label'

test.each([
    [0, false, '0:00'],
    [65_032.4, false, '1:05'],
    [65_032.4, true, '1:05.032'],
    [600_000, true, '10:00.000'],
])('%d, exact %s, is %s', (ms, isExact, expected) => {
    expect(timeLabel(ms, isExact)).toBe(expected)
})
