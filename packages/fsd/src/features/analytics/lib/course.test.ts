import { expect, test } from 'vitest'
import { clockTicks, countUntil, courseOf, stepPath } from './course'

const HOUR = 60 * 60 * 1000

test('runs from the first sign-up to the last call', () => {
    expect(courseOf([1 * HOUR, 2 * HOUR], [3 * HOUR])).toEqual({
        from: HOUR,
        until: 3 * HOUR,
        signUps: [1 * HOUR, 2 * HOUR],
        calls: [3 * HOUR],
        strays: 0,
    })
    expect(courseOf([], [])).toBeNull()
})

test('leaves out what happened the morning after', () => {
    expect(courseOf([1 * HOUR, 2 * HOUR, 15 * HOUR], [3 * HOUR])).toMatchObject(
        { until: 3 * HOUR, signUps: [1 * HOUR, 2 * HOUR], strays: 1 }
    )
})

test('draws a step at every time', () => {
    expect(countUntil([1, 2, 2, 5], 2)).toBe(3)
    expect(stepPath([0, 5, 10], { from: 0, until: 10 }, 4)).toBe(
        'M0 100H0V75H50V50H100V25H100'
    )
})

test('has no more than six marks on the clock', () => {
    expect(clockTicks({ from: 0.7 * HOUR, until: 2.2 * HOUR })).toEqual([
        1 * HOUR,
        1.5 * HOUR,
        2 * HOUR,
    ])
    expect(
        clockTicks({ from: 1, until: 12 * HOUR }).map((tick) => tick / HOUR)
    ).toEqual([3, 6, 9, 12])
})
