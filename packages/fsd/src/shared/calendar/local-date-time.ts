import { calendarDayOf } from '@looney/domain/calendar-day'

/** What an input of type `datetime-local` holds for a moment, where the reader is. */
export function toLocalDateTime(instant: number): string {
    const date = new Date(instant)
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')

    return `${calendarDayOf(date)}T${hours}:${minutes}`
}

export function fromLocalDateTime(text: string): number {
    return new Date(text).getTime()
}
