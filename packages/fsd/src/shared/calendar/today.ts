'use client'

import { calendarDayOf } from '@looney/domain/calendar-day'
import { useSyncExternalStore } from 'react'

const CHECK_MS = 60 * 1000

const readToday = () => calendarDayOf(new Date())

// A phone stops timers in the background, so coming back checks as well.
function subscribe(onChange: () => void) {
    const timer = setInterval(onChange, CHECK_MS)

    document.addEventListener('visibilitychange', onChange)

    return () => {
        clearInterval(timer)
        document.removeEventListener('visibilitychange', onChange)
    }
}

/** The calendar day where the user is, which moves on at midnight. */
export function useToday(): string {
    return useSyncExternalStore(subscribe, readToday, readToday)
}
