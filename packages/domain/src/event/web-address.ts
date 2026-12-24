const WEB_ADDRESS = /^https?:\/\/[^\s/?#]+\.[^\s./?#]{2,}(?:[/?#]\S*)?$/i
const OTHER_SCHEME = /^[a-z][a-z\d+.-]*:(?!\d)/i

/**
 * Completes an address typed without `https://`. Null for anything a link must
 * not lead to, such as `javascript:`. Empty text stays empty.
 */
export function parseWebAddress(text: string): string | null {
    const typed = text.trim()

    if (typed === '') {
        return ''
    }

    const isComplete = /^https?:\/\//i.test(typed)

    if (!isComplete && OTHER_SCHEME.test(typed)) {
        return null
    }

    const address = isComplete ? typed : `https://${typed}`

    return WEB_ADDRESS.test(address) ? address : null
}
