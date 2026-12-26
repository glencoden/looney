import { log } from './log'
import { watch } from './watch'

function required(name: string): string {
    const value = process.env[name]

    if (!value) {
        console.error(`${name} is not set (see README.md)`)
        process.exit(1)
    }

    return value
}

const stop = new AbortController()

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.on(signal, () => stop.abort())
}

await watch(
    {
        signalApiUrl: required('SIGNAL_API_URL'),
        signalNumber: required('SIGNAL_NUMBER'),
        ingestUrl: required('INGEST_URL'),
        ingestSecret: required('INGEST_SECRET'),
        storePath: process.env.STORE_PATH ?? 'outbox.db',
        healthEveryMs: 5 * 60 * 1000,
    },
    log,
    stop.signal
)
