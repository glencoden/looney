const FIRST_MS = 1000
const LONGEST_MS = 5 * 60 * 1000

/** Doubles with every failure in a row, counted from 1. */
export function backoffMs(failures: number): number {
    return Math.min(LONGEST_MS, FIRST_MS * 2 ** (failures - 1))
}

/** Resolves early, and never rejects, once the signal is aborted. */
export function sleep(ms: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve) => {
        const timer = setTimeout(done, ms)

        function done() {
            clearTimeout(timer)
            signal.removeEventListener('abort', done)
            resolve()
        }

        signal.addEventListener('abort', done)

        if (signal.aborted) {
            done()
        }
    })
}
