import { classes } from '../lib/classes'
import {
    useEffect,
    useEffectEvent,
    useRef,
    type PointerEvent,
    type ReactNode,
} from 'react'

const DRAG_STARTS_PX = 8
const DISMISS_PX = 72
const FLING_PX_PER_MS = 0.4

/**
 * A sheet of paper that comes up from the foot of the app. It stays mounted
 * while closed, so that it slides both ways. A swipe down, a tap beside it,
 * Escape and the back button close it.
 */
export function BottomSheet({
    isOpen,
    label,
    onClose,
    children,
}: {
    isOpen: boolean
    /** Read out as the name of the dialog. */
    label: string
    onClose: () => void
    children: ReactNode
}) {
    const panel = useRef<HTMLDivElement>(null)
    const drag = useRef<{ y: number; at: number; isMoving: boolean } | null>(
        null
    )

    const close = useEffectEvent(onClose)

    useEffect(() => {
        const sheet = panel.current

        if (!sheet) {
            return
        }

        // Whatever a swipe left on it.
        sheet.style.transform = ''
        sheet.style.transition = ''

        if (!isOpen) {
            return
        }

        const opener = document.activeElement

        // A sheet that needs typing first brings the keyboard with it.
        const first = sheet.querySelector<HTMLElement>('[data-autofocus]')

        ;(first ?? sheet).focus({ preventScroll: true })

        function closeOnEscape(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                close()
            }
        }

        document.addEventListener('keydown', closeOnEscape)

        return () => {
            document.removeEventListener('keydown', closeOnEscape)

            if (opener instanceof HTMLElement && opener.isConnected) {
                opener.focus({ preventScroll: true })
            }
        }
    }, [isOpen])

    function start(event: PointerEvent) {
        const isTyping =
            event.target instanceof Element &&
            event.target.closest('input, textarea') !== null

        if (!isTyping && event.isPrimary) {
            drag.current = {
                y: event.clientY,
                at: event.timeStamp,
                isMoving: false,
            }
        }
    }

    function move(event: PointerEvent) {
        const sheet = panel.current
        const held = drag.current

        if (!sheet || !held) {
            return
        }

        const down = event.clientY - held.y

        if (!held.isMoving && down > DRAG_STARTS_PX) {
            held.isMoving = true
            sheet.setPointerCapture(event.pointerId)
            sheet.style.transition = 'none'
        }

        if (held.isMoving) {
            sheet.style.transform = `translateY(${Math.max(0, down)}px)`
        }
    }

    function end(event: PointerEvent) {
        const sheet = panel.current
        const held = drag.current

        drag.current = null

        if (!sheet || !held?.isMoving) {
            return
        }

        const down = event.clientY - held.y
        const speed = down / Math.max(1, event.timeStamp - held.at)
        const isDismissed =
            event.type === 'pointerup' &&
            (down > DISMISS_PX || (down > 24 && speed > FLING_PX_PER_MS))

        // The finger let go of a drag, not of a button under it.
        sheet.addEventListener('click', swallow, { capture: true, once: true })
        setTimeout(() => sheet.removeEventListener('click', swallow, true))

        sheet.style.transition = ''
        sheet.style.transform = isDismissed ? 'translateY(100%)' : ''

        if (isDismissed) {
            onClose()
        }
    }

    return (
        <div
            className={classes(
                'absolute inset-0 z-40 flex flex-col justify-end',
                // Hidden only once it has slid away, and there at once.
                !isOpen && 'invisible transition-[visibility] duration-[180ms]'
            )}
            inert={!isOpen}
        >
            <div
                aria-hidden
                onClick={onClose}
                className={classes(
                    'absolute inset-0 bg-black/60 transition-opacity duration-[180ms]',
                    !isOpen && 'opacity-0'
                )}
            />
            <div
                ref={panel}
                role="dialog"
                aria-modal
                aria-label={label}
                tabIndex={-1}
                onPointerDown={start}
                onPointerMove={move}
                onPointerUp={end}
                onPointerCancel={end}
                className={classes(
                    'surface-paper relative max-h-full touch-none border-t-4 border-black bg-white pb-[env(safe-area-inset-bottom)] transition-transform duration-[180ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] will-change-transform outline-none',
                    !isOpen && 'translate-y-full'
                )}
            >
                <div
                    aria-hidden
                    className="mx-auto mt-2 h-1.5 w-12 bg-black/25"
                />
                {children}
            </div>
        </div>
    )
}

function swallow(event: Event) {
    event.stopPropagation()
    event.preventDefault()
}
