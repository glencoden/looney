/**
 * Keeps `--app-height` and `--app-top` at what is left of the screen beside
 * the keyboard, which an iPhone lays over the page without telling the layout.
 */
export function watchViewport(): () => void {
    const viewport = window.visualViewport

    if (!viewport) {
        return () => {}
    }

    function measure() {
        const { style } = document.documentElement

        style.setProperty('--app-height', `${viewport!.height}px`)
        style.setProperty('--app-top', `${viewport!.offsetTop}px`)
    }

    measure()
    viewport.addEventListener('resize', measure)
    viewport.addEventListener('scroll', measure)

    return () => {
        viewport.removeEventListener('resize', measure)
        viewport.removeEventListener('scroll', measure)
    }
}
