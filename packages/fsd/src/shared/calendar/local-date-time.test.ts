import { expect, test } from 'vitest'
import { formatInstant } from './format-instant'
import { fromLocalDateTime, toLocalDateTime } from './local-date-time'

test('goes from a moment to the field and back, to the minute', () => {
    const moment = new Date(2027, 0, 5, 9, 7, 30).getTime()

    expect(toLocalDateTime(moment)).toBe('2027-01-05T09:07')
    expect(fromLocalDateTime('2027-01-05T09:07')).toBe(moment - 30_000)
})

test('names the year only where it is another one', () => {
    const moment = new Date(2027, 0, 15, 20, 0).getTime()
    const at = (year: number) => new Date(year, 5, 1).getTime()

    expect(formatInstant(moment, at(2027))).toBe('Fri 15 Jan, 20:00')
    expect(formatInstant(moment, at(2028))).toBe('Fri 15 Jan 2027, 20:00')
})
