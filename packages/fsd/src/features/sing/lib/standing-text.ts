import type { Dictionary } from './dictionary'
import type { Standing } from './standing'

/** Where a lip stands, in a few words. */
export function standingText(standing: Standing, texts: Dictionary): string {
    const { status } = texts

    if (standing.kind === 'sending') {
        return status.sending
    }

    if (standing.kind !== 'waiting' && standing.kind !== 'up-next') {
        return status[standing.kind]
    }

    const place =
        standing.ahead === null
            ? null
            : standing.ahead === 0
              ? status.next
              : status.ahead(standing.ahead)

    if (standing.kind === 'waiting') {
        return place ?? ''
    }

    return standing.ahead === 0 || place === null
        ? (place ?? status.upNext)
        : `${status.upNext} · ${place}`
}
