const PRESSABLE = 'button, a, [role="button"]'
const PRESSED = 'data-pressed'
/** Long enough to be seen under a tap that is over in a moment. */
const SEEN_MS = 120

/**
 * Marks what a finger touches as pressed the moment it comes down, which
 * `:active` on a phone does late or not at all. Scrolling away lets go at
 * once. Style it with the `pressed:` variant.
 */
export function watchPresses(): () => void {
    let held: { element: Element; since: number } | null = null

    function release(isSeen: boolean) {
        if (!held) {
            return
        }

        const { element, since } = held
        const rest = isSeen ? since + SEEN_MS - performance.now() : 0

        held = null

        if (rest > 0) {
            setTimeout(() => element.removeAttribute(PRESSED), rest)
        } else {
            element.removeAttribute(PRESSED)
        }
    }

    function press(event: PointerEvent) {
        const element =
            event.target instanceof Element
                ? event.target.closest(PRESSABLE)
                : null

        release(false)

        if (element && !element.matches(':disabled, [aria-disabled="true"]')) {
            element.setAttribute(PRESSED, '')
            held = { element, since: performance.now() }
        }
    }

    const letGo = () => release(true)
    const drop = () => release(false)
    const options = { capture: true, passive: true }

    document.addEventListener('pointerdown', press, options)
    document.addEventListener('pointerup', letGo, options)
    document.addEventListener('pointercancel', drop, options)

    return () => {
        drop()
        document.removeEventListener('pointerdown', press, options)
        document.removeEventListener('pointerup', letGo, options)
        document.removeEventListener('pointercancel', drop, options)
    }
}
