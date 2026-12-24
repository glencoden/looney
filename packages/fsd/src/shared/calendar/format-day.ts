import { dayAsUtcDate, daysBetween } from '@looney/domain/calendar-day'

export function formatDay(
    day: string,
    parts: Intl.DateTimeFormatOptions
): string {
    return new Intl.DateTimeFormat('en-GB', {
        ...parts,
        timeZone: 'UTC',
    }).format(dayAsUtcDate(day))
}

const relative = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' })

/** `Today`, `Tomorrow`, `In 5 days`, and coarser the further away. */
export function relativeDay(day: string, today: string): string {
    const days = daysBetween(today, day)
    const distance = Math.abs(days)
    const text =
        distance < 14
            ? relative.format(days, 'day')
            : distance < 60
              ? relative.format(Math.round(days / 7), 'week')
              : distance < 700
                ? relative.format(Math.round(days / 30.44), 'month')
                : relative.format(Math.round(days / 365.25), 'year')

    return text.charAt(0).toUpperCase() + text.slice(1)
}
