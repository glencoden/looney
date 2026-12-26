import type { IncomingChatMessage } from '@looney/domain/chat'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { backoffMs } from '../src/backoff'
import { watch } from '../src/watch'
import { startFakeSignalApi } from './fake-signal-api'
import frames from './fixtures/frames.json' with { type: 'json' }

const NUMBER = frames.account

let folder: string
let cleanUps: (() => unknown)[]

beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'signal-watcher-'))
    cleanUps = []
})

afterEach(async () => {
    for (const cleanUp of cleanUps.reverse()) {
        await cleanUp()
    }

    rmSync(folder, { recursive: true })
})

/** Answers with `answer`, and keeps the texts of what it accepted. */
async function startIngest() {
    const texts: string[] = []
    const authorizations = new Set<string | undefined>()
    let answer = (_messages: IncomingChatMessage[]) => 200
    const server = createServer(async (request, response) => {
        let body = ''

        for await (const chunk of request) {
            body += chunk
        }

        const { messages } = JSON.parse(body) as {
            messages: IncomingChatMessage[]
        }
        const status = answer(messages)

        authorizations.add(request.headers.authorization)

        if (status === 200) {
            texts.push(...messages.map(({ text }) => text))
        }

        response.writeHead(status).end('{}')
    })

    await new Promise<void>((resolve) => server.listen(0, resolve))
    cleanUps.push(() => {
        server.closeAllConnections()
        server.close()
    })

    return {
        url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
        texts,
        authorizations,
        answerWith: (next: typeof answer) => {
            answer = next
        },
    }
}

async function startSignal() {
    const signal = await startFakeSignalApi(NUMBER)

    cleanUps.push(signal.close)

    return signal
}

function startWatcher(signalApiUrl: string, ingestUrl: string) {
    const stop = new AbortController()
    const log = vi.fn()
    const ended = watch(
        {
            signalApiUrl,
            signalNumber: NUMBER,
            ingestUrl,
            ingestSecret: 'secret',
            storePath: join(folder, 'outbox.db'),
            healthEveryMs: 60_000,
        },
        log,
        stop.signal
    )
    const end = () => {
        stop.abort()

        return ended
    }

    cleanUps.push(end)

    return { log, end }
}

const said = (text: string) => {
    const frame = structuredClone(frames.messages.text)

    frame.envelope.dataMessage.message = text

    return frame
}

const soon = { timeout: 8000 }

test('hands on the texts of the group in order, and nothing else', async () => {
    const signal = await startSignal()
    const ingest = await startIngest()

    startWatcher(signal.url, ingest.url)
    await vi.waitFor(() => expect(signal.connections()).toBe(1), soon)

    for (const frame of [
        ...Object.values(frames.messages),
        ...Object.values(frames.ignored),
        said('zuletzt'),
    ]) {
        signal.send(frame)
    }

    await vi.waitFor(() => expect(ingest.texts).toContain('zuletzt'), soon)
    expect(ingest.texts).toEqual([
        'Soundcheck Samstag doch erst 18 Uhr',
        '@Jonas passt, sag ich @+4915550000009 auch',
        'Der Bühnenplan',
        'Soundcheck Samstag doch erst 18:30',
        'zuletzt',
    ])
    expect([...ingest.authorizations]).toEqual(['Bearer secret'])
})

test('keeps what it cannot deliver, over a restart too', async () => {
    const signal = await startSignal()
    const ingest = await startIngest()

    ingest.answerWith(() => 503)

    const first = startWatcher(signal.url, ingest.url)

    await vi.waitFor(() => expect(signal.connections()).toBe(1), soon)
    signal.send(said('eins'))
    signal.send(said('zwei'))
    await vi.waitFor(
        () =>
            expect(first.log).toHaveBeenCalledWith(
                'delivery failed',
                expect.objectContaining({ status: 503 })
            ),
        soon
    )
    await first.end()
    expect(first.log).toHaveBeenLastCalledWith(
        'health',
        expect.objectContaining({ received: 2, delivered: 0, waiting: 2 })
    )

    ingest.answerWith(() => 200)
    startWatcher(signal.url, ingest.url)
    await vi.waitFor(() => expect(ingest.texts).toEqual(['eins', 'zwei']), soon)
})

test('connects again after the connection is lost', async () => {
    const signal = await startSignal()
    const ingest = await startIngest()
    const { log } = startWatcher(signal.url, ingest.url)

    await vi.waitFor(() => expect(signal.connections()).toBe(1), soon)
    signal.drop()
    await vi.waitFor(
        () =>
            expect(log).toHaveBeenCalledWith('disconnected', expect.anything()),
        soon
    )
    await vi.waitFor(() => expect(signal.connections()).toBe(1), soon)
    signal.send(said('wieder da'))
    await vi.waitFor(() => expect(ingest.texts).toEqual(['wieder da']), soon)
})

test('puts aside the one message the endpoint turns down', async () => {
    const signal = await startSignal()
    const ingest = await startIngest()

    ingest.answerWith(() => 503)

    const { log, end } = startWatcher(signal.url, ingest.url)

    await vi.waitFor(() => expect(signal.connections()).toBe(1), soon)

    for (const text of ['a', 'b', 'bad', 'c', 'd']) {
        signal.send(said(text))
    }

    ingest.answerWith((messages) =>
        messages.some(({ text }) => text === 'bad') ? 400 : 200
    )
    await vi.waitFor(() => expect(ingest.texts).toContain('d'), soon)
    expect(ingest.texts).toEqual(['a', 'b', 'c', 'd'])
    await end()
    expect(log).toHaveBeenLastCalledWith(
        'health',
        expect.objectContaining({ delivered: 4, waiting: 0, rejected: 1 })
    )
    expect(JSON.stringify(log.mock.calls)).not.toContain('bad')
})

test('does not settle for an API that lacks the number', async () => {
    const signal = await startFakeSignalApi('+490000')

    cleanUps.push(signal.close)

    const { log } = startWatcher(signal.url, 'http://127.0.0.1:1')

    await vi.waitFor(
        () =>
            expect(log).toHaveBeenCalledWith(
                'disconnected',
                expect.objectContaining({
                    error: expect.stringContaining('is not registered'),
                })
            ),
        soon
    )
})

test('waits longer with every failure, up to five minutes', () => {
    expect([1, 2, 3, 9, 10, 50].map(backoffMs)).toEqual([
        1000, 2000, 4000, 256_000, 300_000, 300_000,
    ])
})
