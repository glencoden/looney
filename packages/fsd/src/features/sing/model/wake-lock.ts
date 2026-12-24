import { useEffect } from 'react'

/** Keeps the screen on while `isWanted`, where the phone lets a page do that. */
export function useWakeLock(isWanted: boolean) {
    useEffect(() => {
        if (!isWanted || !('wakeLock' in navigator)) {
            return
        }

        let lock: WakeLockSentinel | null = null
        let isOver = false

        // The phone takes the lock away whenever the page is hidden.
        async function hold() {
            if (document.visibilityState !== 'visible' || lock) {
                return
            }

            try {
                const taken = await navigator.wakeLock.request('screen')

                taken.addEventListener('release', () => {
                    lock = null
                })

                if (isOver) {
                    void taken.release()
                } else {
                    lock = taken
                }
            } catch {
                // Refused, on a low battery for example.
            }
        }

        void hold()
        document.addEventListener('visibilitychange', hold)

        return () => {
            isOver = true
            document.removeEventListener('visibilitychange', hold)
            void lock?.release()
        }
    }, [isWanted])
}
