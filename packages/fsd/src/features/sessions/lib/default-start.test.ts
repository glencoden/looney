import { expect, test } from 'vitest'
import { defaultStart } from './default-start'

test.each([
    [null, '2027-01-15T21:30'],
    ['2027-01-15', '2027-01-15T21:30'],
    ['2027-01-10', '2027-01-15T21:30'],
    ['2027-02-01', '2027-02-01T20:00'],
])('for an event on %s it is %s', (eventDate, start) => {
    expect(defaultStart('2027-01-15T21:30', eventDate)).toBe(start)
})
