'use client'

import { useConvexConnectionState } from 'convex/react'
import { useEffect, useState, useSyncExternalStore } from 'react'

const GRACE_MS = 2000

function subscribe(onChange: () => void) {
    window.addEventListener('online', onChange)
    window.addEventListener('offline', onChange)

    return () => {
        window.removeEventListener('online', onChange)
        window.removeEventListener('offline', onChange)
    }
}

/** Whether the board has been cut off for longer than a hiccup. */
export function useIsCutOff(): boolean {
    const { isWebSocketConnected } = useConvexConnectionState()
    // The socket takes a while to notice that the network is gone.
    const isOnline = useSyncExternalStore(
        subscribe,
        () => navigator.onLine,
        () => true
    )
    const isConnected = isWebSocketConnected && isOnline
    const [isCutOff, setIsCutOff] = useState(false)

    useEffect(() => {
        const timer = setTimeout(
            () => setIsCutOff(!isConnected),
            isConnected ? 0 : GRACE_MS
        )

        return () => clearTimeout(timer)
    }, [isConnected])

    return isCutOff
}
