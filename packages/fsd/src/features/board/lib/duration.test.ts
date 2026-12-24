import { expect, test } from 'vitest'
import { stopwatch, waitingTime } from './duration'

const MINUTE = 60_000

test.each([
    [-5000, '0:00'],
    [7999, '0:07'],
    [64 * MINUTE + 7000, '1:04:07'],
    [48 * 60 * MINUTE + 5 * MINUTE, '2 d 0:05:00'],
])('a stopwatch at %i ms shows %s', (duration, shown) => {
    expect(stopwatch(duration)).toBe(shown)
})

test.each([
    [-5000, 'now'],
    [12.9 * MINUTE, '12 min'],
    [65 * MINUTE, '1 h 05'],
    [50 * 60 * MINUTE, '2 d'],
])('%i ms of waiting read %s', (duration, shown) => {
    expect(waitingTime(duration)).toBe(shown)
})
