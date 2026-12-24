import { useEffect, useState } from 'react'

const HIDE_AFTER_MS = 2000

/** Whether the pointer has rested, and so has no business on the stage. */
export function useIsPointerIdle(): boolean {
    const [isIdle, setIsIdle] = useState(true)

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>

        function wake() {
            setIsIdle(false)
            clearTimeout(timer)
            timer = setTimeout(() => setIsIdle(true), HIDE_AFTER_MS)
        }

        window.addEventListener('pointermove', wake)

        return () => {
            clearTimeout(timer)
            window.removeEventListener('pointermove', wake)
        }
    }, [])

    return isIdle
}
