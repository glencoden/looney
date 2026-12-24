import { expect, test } from 'vitest'
import { formatDay, relativeDay } from './format-day'

test('names the day itself, whatever the time zone', () => {
    expect(formatDay('2027-01-16', { weekday: 'long', day: 'numeric' })).toBe(
        'Saturday 16'
    )
})

test.each([
    ['2027-01-15', 'Today'],
    ['2027-01-16', 'Tomorrow'],
    ['2027-01-14', 'Yesterday'],
    ['2027-01-20', 'In 5 days'],
    ['2027-02-05', 'In 3 weeks'],
    ['2027-06-15', 'In 5 months'],
    ['2026-12-01', '6 weeks ago'],
])('%s is %s', (day, text) => {
    expect(relativeDay(day, '2027-01-15')).toBe(text)
})
