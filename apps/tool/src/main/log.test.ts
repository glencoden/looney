import {
    formatLogEntry,
    MAX_LOG_BATCH_LENGTH,
    parseLog,
    type ToolLogEntry,
} from '@looney/domain/stage'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { listLogFiles, LogFile } from './log-file'
import { LogUpload, type LogUploadDeps, type UploadPlace } from './log-upload'

let directory: string

beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'stage-log-'))
})
afterEach(() => rm(directory, { recursive: true }))

let now = Date.parse('2027-01-15T20:00Z')

function openLog(runId: string, limits = {}) {
    // A run starts later than the one before.
    now += 1000

    return new LogFile({
        directory,
        run: { runId, machineId: 'machine', version: '1', system: 'test' },
        clock: { now: () => now, ms: () => 0 },
        ...limits,
    })
}

const session = (sessionId: string | null) =>
    ({
        kind: 'session',
        sessionId,
        title: null,
        isOnline: true,
        isListening: true,
    }) as const
const screen = (name: string) => ({ kind: 'screen', name }) as const

type Sent = Parameters<LogUploadDeps['send']>[0]

function uploader(given: Partial<LogUploadDeps> = {}): {
    sent: Sent[]
    place: () => UploadPlace | null
    run: () => Promise<void>
} {
    const sent: Sent[] = []
    let place = given.place ?? null
    const upload = new LogUpload({
        directory,
        place,
        send: async (batch) => {
            sent.push(batch)

            return { storedUntilSeq: parseLog(batch.log).at(-1)!.seq }
        },
        keepPlace: (next) => (place = next),
        onProblem: () => {},
        ...given,
    })

    return { sent, place: () => place, run: () => upload.run() }
}

const summaryOf = (sent: Sent[]) =>
    sent.map(({ runId, sessionId, log }) => [
        runId,
        sessionId,
        parseLog(log).map(({ seq }) => seq),
    ])

test('writes entries in order, into files that each stand alone', async () => {
    const log = openLog('run', { fileBytes: 400 })

    log.record(session('s1'))

    for (let index = 0; index < 20; index += 1) {
        log.record(screen(`view ${index}`))
    }

    await log.flush()

    const names = await listLogFiles(directory)
    const files = await Promise.all(
        names.map(async (name) =>
            parseLog(await readFile(join(directory, name), 'utf8'))
        )
    )

    expect(names.length).toBeGreaterThan(2)
    expect(files.flat().map(({ seq }) => seq)).toEqual(
        files.flat().map((_, index) => index)
    )
    expect(files.map(([first]) => first)).toEqual(
        files.map((_, index) =>
            expect.objectContaining({
                kind: 'run',
                runId: 'run',
                sessionId: index === 0 ? null : 's1',
            })
        )
    )
})

test('keeps only the newest files', async () => {
    for (const runId of ['a', 'b', 'c']) {
        await openLog(runId).flush()
    }

    await openLog('d', { fileCount: 2 }).flush()
    // Making room goes on beside the writing.
    await expect
        .poll(async () => (await listLogFiles(directory)).length)
        .toBeLessThan(4)
})

test('sends each entry once, cut where the session changes', async () => {
    const log = openLog('run')

    log.record(screen('home'))
    log.record(session('s1'))
    log.record(screen('käll'))
    await log.flush()

    const { sent, place, run } = uploader()

    await run()
    expect(summaryOf(sent)).toEqual([
        ['run', null, [0, 1]],
        ['run', 's1', [2, 3]],
    ])

    await run()
    expect(sent).toHaveLength(2)

    log.record(screen('lyrics'))
    await log.flush()

    // Another start of the tool, going on where the last one stopped.
    const next = uploader({ place: place() })

    await next.run()
    expect(summaryOf(next.sent)).toEqual([['run', 's1', [4]]])
})

test('goes from one file to the next, whatever run it is of', async () => {
    await openLog('first').flush()
    await openLog('second').flush()

    const { sent, run } = uploader()

    await run()
    expect(sent.map(({ runId }) => runId)).toEqual(['first', 'second'])
})

test('sends again what got no answer, and goes on after what had arrived', async () => {
    const log = openLog('run')

    log.record(screen('one'))
    await log.flush()

    let isOffline = true
    const sent: Sent[] = []
    const { run } = uploader({
        send: async (batch) => {
            sent.push(batch)

            if (isOffline) {
                throw new TypeError('fetch failed')
            }

            return {
                storedUntilSeq: Math.min(
                    sent.length === 2 ? 1 : Infinity,
                    parseLog(batch.log).at(-1)!.seq
                ),
            }
        },
    })

    await run()
    isOffline = false
    log.record(screen('two'))
    await log.flush()
    await run()

    expect(summaryOf(sent)).toEqual([
        ['run', null, [0, 1]],
        ['run', null, [0, 1, 2]],
        ['run', null, [2]],
    ])
})

test('sends no more at once than the backend takes', async () => {
    const log = openLog('run')

    for (let index = 0; index < 300; index += 1) {
        log.record(screen('ä'.repeat(1000)))
    }

    await log.flush()

    const { sent, run } = uploader()

    await run()
    expect(sent.length).toBeGreaterThan(1)
    expect(
        Math.max(...sent.map(({ log: text }) => text.length))
    ).toBeLessThanOrEqual(MAX_LOG_BATCH_LENGTH)
    expect(sent.flatMap(({ log: text }) => parseLog(text))).toHaveLength(301)
})

test('gives up a stretch that is turned down again and again', async () => {
    const log = openLog('run')

    log.record(session('s1'))
    await log.flush()

    const problems: unknown[] = []
    const accepted: (string | null)[] = []
    const { run } = uploader({
        send: async ({ sessionId, log: text }) => {
            if (sessionId === null) {
                throw new Error('Server Error')
            }

            accepted.push(sessionId)

            return { storedUntilSeq: parseLog(text).at(-1)!.seq }
        },
        onProblem: (error) => problems.push(error),
    })

    for (let attempt = 0; attempt < 6; attempt += 1) {
        await run()
        await new Promise((resolve) => setTimeout(resolve, 5))
    }

    expect(problems).toHaveLength(1)
    expect(accepted).toEqual(['s1'])
})

test('passes over what is no entry, and waits for a line to be complete', async () => {
    const run = {
        seq: 0,
        at: 0,
        ms: 0,
        kind: 'run',
        runId: 'run',
        machineId: 'machine',
        version: '1',
        system: 'test',
        sessionId: null,
    } satisfies ToolLogEntry
    const path = join(directory, 'a.jsonl')

    await writeFile(path, `nonsense\n${formatLogEntry(run)}{"seq":1`)

    const { sent, run: upload } = uploader()

    await upload()
    expect(summaryOf(sent)).toEqual([['run', null, [0]]])
})
