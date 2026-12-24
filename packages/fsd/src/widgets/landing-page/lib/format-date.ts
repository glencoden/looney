import { dayAsUtcDate } from '@looney/domain/calendar-day'
import type { Locale } from '../model/content'

const LANGUAGE_TAGS: Record<Locale, string> = { de: 'de-DE', en: 'en-GB' }

function part(
    day: string,
    locale: Locale,
    options: Intl.DateTimeFormatOptions
) {
    return new Intl.DateTimeFormat(LANGUAGE_TAGS[locale], {
        ...options,
        timeZone: 'UTC',
    }).format(dayAsUtcDate(day))
}

/** A calendar day in the pieces a ticket stub shows, and as one line. */
export function dateParts(day: string, locale: Locale) {
    return {
        weekday: part(day, locale, { weekday: 'short' }).replace('.', ''),
        day: part(day, locale, { day: 'numeric' }).replace('.', ''),
        month: part(day, locale, { month: 'long' }),
        year: part(day, locale, { year: 'numeric' }),
        full: part(day, locale, { dateStyle: 'full' }),
        short: part(day, locale, { dateStyle: 'medium' }),
    }
}
