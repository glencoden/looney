import { expect, test } from 'vitest'
import { addLogSummaries, summarizeLog } from './log-summary'
import { syntheticLog } from './synthetic-log'
import { formatLogEntry, parseLog, type ToolLogEntry } from './tool-log'

const entry = (seq: number, event: object) =>
    ({ seq, at: seq, ms: seq, ...event }) as ToolLogEntry

test('reads back what it wrote, without a line that was cut off', () => {
    const entries = syntheticLog('clean')
    const text = entries.map(formatLogEntry).join('')

    expect(parseLog(text)).toEqual(entries)
    expect(parseLog(text.slice(0, -5))).toEqual(entries.slice(0, -1))
    expect(parseLog('null\n{"kind":"song"}\n[]')).toEqual([])
})

test('counts steps by cause, and apart from them the notes that moved nothing', () => {
    const place = { line: 0, word: 0, syllable: 1 }
    const entries = [
        entry(0, { kind: 'step', cause: 'note', place }),
        entry(1, { kind: 'step', cause: 'note', place: null }),
        entry(2, { kind: 'step', cause: 'key', place }),
        entry(3, { kind: 'step', cause: 'key', place: null }),
        entry(4, { kind: 'step', cause: 'reset', place }),
        entry(5, { kind: 'connection', isOnline: false }),
        entry(6, { kind: 'connection', isOnline: true }),
        entry(7, { kind: 'error', where: 'udp', message: 'gone' }),
    ]
    const summary = summarizeLog(entries)

    expect(summary).toMatchObject({
        steps: { note: 1, key: 1, reset: 1 },
        idleNotes: 1,
        disconnects: 1,
        errors: 1,
    })
})

test('the summaries of parts add up to that of the whole', () => {
    const entries = syntheticLog('lost-datagram')

    expect(
        addLogSummaries(
            summarizeLog(entries.slice(0, 31)),
            summarizeLog(entries.slice(31))
        )
    ).toEqual(summarizeLog(entries))
})
