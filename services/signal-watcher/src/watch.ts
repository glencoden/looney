import { deliver } from './deliver'
import { chatMessageOf, envelopeOf } from './envelope'
import type { Log } from './log'
import { receive } from './receive'
import { Store } from './store'

export type Settings = {
    /** Where signal-cli-rest-api answers. */
    signalApiUrl: string
    /** The bot's own number, `+49…`. */
    signalNumber: string
    ingestUrl: string
    ingestSecret: string
    /** The file of the outbox. */
    storePath: string
    healthEveryMs: number
}

/** Runs until it is aborted. What is undelivered then waits in the store. */
export async function watch(
    {
        signalApiUrl,
        signalNumber,
        ingestUrl,
        ingestSecret,
        storePath,
        healthEveryMs,
    }: Settings,
    log: Log,
    signal: AbortSignal
) {
    const store = new Store(storePath)
    const health = {
        isConnected: false,
        received: 0,
        delivered: 0,
        lastMessageAt: null as string | null,
    }
    const logHealth = () =>
        log('health', {
            ...health,
            waiting: store.count('outbox'),
            rejected: store.count('rejected'),
        })
    const timer = setInterval(logHealth, healthEveryMs)

    function take(frame: string) {
        const envelope = envelopeOf(frame)
        const message =
            envelope &&
            chatMessageOf(envelope, signalNumber, (senderId) =>
                store.nameOf(senderId)
            )

        if (!message) {
            return
        }

        if (message.senderName) {
            store.rememberName(message.senderId, message.senderName)

            if (envelope.sourceNumber) {
                store.rememberName(envelope.sourceNumber, message.senderName)
            }
        }

        store.add(message)
        health.received += 1
        health.lastMessageAt = new Date().toISOString()
    }

    logHealth()
    await Promise.all([
        receive({
            apiUrl: signalApiUrl,
            number: signalNumber,
            log,
            signal,
            onConnected: (isConnected) => {
                health.isConnected = isConnected
            },
            onFrame: take,
        }),
        deliver({
            store,
            url: ingestUrl,
            secret: ingestSecret,
            log,
            signal,
            onDelivered: (count) => {
                health.delivered += count
            },
        }),
    ])
    clearInterval(timer)
    logHealth()
    store.close()
}
