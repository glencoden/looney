'use client'

import { useSyncExternalStore } from 'react'

const SECOND = 1000

// A phone stops timers in the background, so coming back checks as well.
function subscribe(onChange: () => void) {
    const timer = setInterval(onChange, SECOND)

    document.addEventListener('visibilitychange', onChange)

    return () => {
        clearInterval(timer)
        document.removeEventListener('visibilitychange', onChange)
    }
}

/** The current instant, renewed once per `period`. */
export function useNow(period = SECOND): number {
    const read = () => Math.floor(Date.now() / period) * period

    return useSyncExternalStore(subscribe, read, read)
}
