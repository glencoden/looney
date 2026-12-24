'use client'

import { sessionStateAt, type SessionState } from '@looney/domain/karaoke'
import { useSyncExternalStore } from 'react'

const CHECK_MS = 1000

// A phone stops timers in the background, so coming back checks as well.
function subscribe(onChange: () => void) {
    const timer = setInterval(onChange, CHECK_MS)

    document.addEventListener('visibilitychange', onChange)

    return () => {
        clearInterval(timer)
        document.removeEventListener('visibilitychange', onChange)
    }
}

/** Moves on by itself when the session starts. */
export function useSessionState(session: {
    startsAt: number
    endedAt: number | null
}): SessionState {
    const read = () => sessionStateAt(session, Date.now())

    return useSyncExternalStore(subscribe, read, read)
}
