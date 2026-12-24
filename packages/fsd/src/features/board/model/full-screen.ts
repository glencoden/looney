'use client'

import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
    document.addEventListener('fullscreenchange', onChange)

    return () => document.removeEventListener('fullscreenchange', onChange)
}

/** Null where the browser has no full screen for pages, as on an iPhone. */
export function useFullScreen() {
    const isSupported = useSyncExternalStore(
        subscribe,
        () => document.fullscreenEnabled === true,
        () => false
    )
    const isOn = useSyncExternalStore(
        subscribe,
        () => document.fullscreenElement !== null,
        () => false
    )

    function toggle() {
        // The browser may decline, which leaves the board as it is.
        const change = isOn
            ? document.exitFullscreen()
            : document.documentElement.requestFullscreen()

        change.catch(() => undefined)
    }

    return isSupported ? { isOn, toggle } : null
}
