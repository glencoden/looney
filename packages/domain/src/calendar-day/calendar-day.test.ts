import { expect, test } from 'vitest'
import {
    addDays,
    calendarDayOf,
    daysBetween,
    isCalendarDay,
} from './calendar-day'

test('takes a day that exists', () => {
    expect(isCalendarDay('2027-02-28')).toBe(true)
    expect(isCalendarDay('2028-02-29')).toBe(true)
})

test.each([
    '',
    '2027-02-29',
    '2027-13-01',
    '2027-1-1',
    '0202-01-01',
    '2027-01-01T00:00:00Z',
])('declines %j', (text) => {
    expect(isCalendarDay(text)).toBe(false)
})

test('is the local day, also just after midnight', () => {
    expect(calendarDayOf(new Date(2027, 0, 5, 0, 1))).toBe('2027-01-05')
    expect(calendarDayOf(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05')
})

test('counts days over a month, a year and a clock change', () => {
    expect(addDays('2027-12-31', 1)).toBe('2028-01-01')
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28')
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2)
    expect(daysBetween('2027-01-02', '2027-01-01')).toBe(-1)
})
