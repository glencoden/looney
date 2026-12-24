const DAY_MS = 24 * 60 * 60 * 1000

/** For counting and formatting in UTC, where every day has 24 hours. */
export function dayAsUtcDate(day: string): Date {
    return new Date(`${day}T00:00:00Z`)
}

function dayFromUtcDate(date: Date): string {
    return date.toISOString().slice(0, 10)
}

/**
 * Whether the text is `YYYY-MM-DD`, names a day that exists, and lies in this
 * century: a date input reports the years 0002, 0020 and 0202 on the way to 2027.
 */
export function isCalendarDay(text: string): boolean {
    return (
        /^20\d\d-\d\d-\d\d$/.test(text) &&
        !Number.isNaN(dayAsUtcDate(text).getTime()) &&
        dayFromUtcDate(dayAsUtcDate(text)) === text
    )
}

/** The day it is at that moment where the code runs. */
export function calendarDayOf(moment: Date): string {
    const month = String(moment.getMonth() + 1).padStart(2, '0')
    const day = String(moment.getDate()).padStart(2, '0')

    return `${moment.getFullYear()}-${month}-${day}`
}

export function addDays(day: string, count: number): string {
    return dayFromUtcDate(
        new Date(dayAsUtcDate(day).getTime() + count * DAY_MS)
    )
}

/** Negative when `to` comes first. */
export function daysBetween(from: string, to: string): number {
    return (dayAsUtcDate(to).getTime() - dayAsUtcDate(from).getTime()) / DAY_MS
}

/** Where the band is at home. Its analytics count in the days of this place. */
export const HOME_TIME_ZONE = 'Europe/Berlin'

/** The day it is at that moment in a time zone, wherever the code runs. */
export function calendarDayIn(instant: number, timeZone: string): string {
    // Swedish writes a date as ISO does.
    return new Intl.DateTimeFormat('sv-SE', { timeZone }).format(instant)
}

/** The moment a day begins in a time zone. */
export function startOfDayIn(day: string, timeZone: string): number {
    const utc = dayAsUtcDate(day).getTime()
    const offsetAt = (instant: number) => {
        const wallClock = new Intl.DateTimeFormat('sv-SE', {
            timeZone,
            dateStyle: 'short',
            timeStyle: 'medium',
        }).format(instant)

        return Date.parse(`${wallClock.replace(' ', 'T')}Z`) - instant
    }

    // The offset at midnight UTC can be that of the other side of a clock change.
    return utc - offsetAt(utc - offsetAt(utc))
}
