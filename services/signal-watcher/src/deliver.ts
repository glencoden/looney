import { INGEST_BOUNDS } from '@looney/domain/chat'
import { backoffMs, sleep } from './backoff'
import type { Log } from './log'
import type { Store } from './store'

const TIMEOUT_MS = 30_000

/** How often an outbox that was empty is looked into. */
const LOOK_AGAIN_MS = 500

/**
 * Hands the messages of the outbox to the ingest endpoint, oldest first, until
 * it is aborted. A batch leaves the outbox once the endpoint has it. One it
 * finds malformed is halved until the message at fault is found and put aside.
 * After any other failure the same batch is sent again.
 */
export async function deliver({
    store,
    url,
    secret,
    log,
    signal,
    onDelivered,
}: {
    store: Store
    url: string
    secret: string
    log: Log
    signal: AbortSignal
    onDelivered: (count: number) => void
}) {
    let failures = 0
    let size = INGEST_BOUNDS.messages

    while (!signal.aborted) {
        const batch = store.next(size)
        const last = batch.at(-1)

        if (!last) {
            await sleep(LOOK_AGAIN_MS, signal)
            continue
        }

        const answer = await post(
            url,
            secret,
            batch.map(({ message }) => message),
            signal
        )

        if (answer.status === 200) {
            store.removeThrough(last.id)
            onDelivered(batch.length)
            failures = 0
            size = INGEST_BOUNDS.messages
        } else if (answer.status === 400 || answer.status === 413) {
            if (batch.length > 1) {
                size = Math.ceil(batch.length / 2)
            } else {
                store.reject(last.id, answer.error)
                log('rejected', { status: answer.status, error: answer.error })
                size = INGEST_BOUNDS.messages
            }
        } else if (!signal.aborted) {
            failures += 1
            log('delivery failed', {
                status: answer.status,
                error: answer.error,
                waiting: store.count('outbox'),
                nextTryInMs: backoffMs(failures),
            })
            await sleep(backoffMs(failures), signal)
        }
    }
}

/** Status 0 where the endpoint could not be reached. */
async function post(
    url: string,
    secret: string,
    messages: object[],
    signal: AbortSignal
): Promise<{ status: number; error: string }> {
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                authorization: `Bearer ${secret}`,
                'content-type': 'application/json',
            },
            body: JSON.stringify({ source: 'signal', messages }),
            signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
        })

        return {
            status: response.status,
            error: response.ok ? '' : (await response.text()).slice(0, 300),
        }
    } catch (error) {
        return { status: 0, error: String(error) }
    }
}
