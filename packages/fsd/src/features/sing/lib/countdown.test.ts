import { expect, test } from 'vitest'
import { countdown } from './countdown'

test.each([
    [0, '00:00'],
    [-5000, '00:00'],
    [1, '00:01'],
    [59_001, '01:00'],
    [65_000, '01:05'],
    [3_909_000, '1:05:09'],
    [30 * 3_600_000, '30:00:00'],
])('%i ms reads %s', (ms, text) => {
    expect(countdown(ms)).toBe(text)
})
