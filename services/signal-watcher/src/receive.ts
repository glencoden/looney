import { backoffMs, sleep } from './backoff'
import type { Log } from './log'

/** A connection that lasted this long was a good one. */
const STEADY_MS = 60_000

/** An API that knows no such number opens a socket on which nothing comes. */
async function requireAccount(apiUrl: string, number: string) {
    const response = await fetch(new URL('/v1/accounts', apiUrl), {
        signal: AbortSignal.timeout(30_000),
    })
    const accounts: unknown = await response.json()

    // Numbers in some versions, objects with a number in others.
    if (!response.ok || !JSON.stringify(accounts).includes(`"${number}"`)) {
        throw new Error(`${number} is not registered with the Signal API`)
    }
}

/** Resolves when the connection has ended. Rejects if it never stood. */
function listen(
    url: URL,
    signal: AbortSignal,
    onOpen: () => void,
    onFrame: (frame: string) => void
): Promise<void> {
    return new Promise((resolve, reject) => {
        const socket = new WebSocket(url)
        const close = () => socket.close()
        let isOpen = false

        signal.addEventListener('abort', close)
        socket.addEventListener('open', () => {
            isOpen = true
            onOpen()
        })
        socket.addEventListener('message', ({ data }) => onFrame(String(data)))
        socket.addEventListener('close', () => {
            signal.removeEventListener('abort', close)

            if (isOpen) {
                resolve()
            } else {
                reject(new Error('The Signal API refused the connection'))
            }
        })
    })
}

/**
 * Listens to the receive socket of signal-cli-rest-api in one of its json-rpc
 * modes until it is aborted, and connects again whenever the socket ends.
 */
export async function receive({
    apiUrl,
    number,
    log,
    signal,
    onConnected,
    onFrame,
}: {
    apiUrl: string
    number: string
    log: Log
    signal: AbortSignal
    onConnected: (isConnected: boolean) => void
    onFrame: (frame: string) => void
}) {
    const url = new URL(`/v1/receive/${encodeURIComponent(number)}`, apiUrl)
    let failures = 0

    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'

    while (!signal.aborted) {
        const startedAt = Date.now()
        let error = 'The connection ended'

        try {
            await requireAccount(apiUrl, number)
            await listen(
                url,
                signal,
                () => {
                    log('connected')
                    onConnected(true)
                },
                onFrame
            )
        } catch (thrown) {
            error = String(thrown)
        }

        onConnected(false)

        if (signal.aborted) {
            return
        }

        failures = Date.now() - startedAt > STEADY_MS ? 1 : failures + 1
        log('disconnected', { error, nextTryInMs: backoffMs(failures) })
        await sleep(backoffMs(failures), signal)
    }
}
