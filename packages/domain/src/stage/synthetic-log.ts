import { parseLyrics } from '../catalog'
import { NOTE_SIGNAL_START, readDatagram, type NoteSignal } from './note-signal'
import type { LoggedSong, ToolLogEntry, ToolLogEvent } from './tool-log'

const NOTE_MS = 400
const NOTE_LENGTH_MS = 300
const FIRST_NOTE_MS = 2000
const WALL_CLOCK = Date.UTC(2027, 0, 15, 20)

const SONG: LoggedSong = {
    lipId: 'synthetic',
    songId: 'synthetic',
    artist: 'The Test Signals',
    title: 'Counting Datagrams',
    lyrics: [
        'Six lit‧tle pack‧ets go out on the wire',
        'Three for the be‧gin‧ning and three for the end',
        'Lose one a‧long the way, the rest are all late',
        'And no‧bo‧dy tells them to count it a‧gain',
    ].join('\n'),
}

/** The bytes are made up. Only their number and, for a mismatch, the second one matter. */
function datagramHex(value: number): string {
    return `696e74002c690000${value.toString(16).padStart(8, '0')}`
}

type Sent = { ms: number; hex: string }

function noteAt(ms: number, index: number): Sent[] {
    const pitch = 60 + (index % 5)
    const send = (start: number, values: number[]) =>
        values.map((value, part) => ({
            ms: start + part * 0.2,
            hex: datagramHex(value),
        }))

    return [
        ...send(ms, [1, pitch, 100]),
        ...send(ms + NOTE_LENGTH_MS, [1, pitch, 64]),
    ]
}

/** One note fewer than syllables, since the first is lit from the start. */
const NOTE_COUNT =
    parseLyrics(SONG.lyrics)
        .flat()
        .reduce((sum, syllables) => sum + syllables.length, 0) - 1

const CLEAN: Sent[][] = Array.from({ length: NOTE_COUNT }, (_, index) =>
    noteAt(FIRST_NOTE_MS + index * NOTE_MS, index)
)

/** The note that something happens to. */
const HIT = 4

const VARIANTS = {
    clean: () => CLEAN.flat(),
    'lost-datagram': () =>
        CLEAN.flatMap((note, index) =>
            index === HIT ? note.filter((_, part) => part !== 1) : note
        ),
    'duplicate-datagram': () =>
        CLEAN.flatMap((note, index) =>
            index === HIT
                ? note.flatMap((sent, part) =>
                      part === 1 ? [sent, sent] : sent
                  )
                : note
        ),
    /** Six notes held up on their way, arriving in one go. */
    burst: () =>
        CLEAN.flatMap((note, index) =>
            index >= HIT && index < HIT + 6
                ? note.map((sent, part) => ({
                      ...sent,
                      ms:
                          FIRST_NOTE_MS +
                          (HIT + 6) * NOTE_MS -
                          20 +
                          (index - HIT) * 2 +
                          part * 0.2,
                  }))
                : note
        ),
}

export type SyntheticLogName = keyof typeof VARIANTS

export const SYNTHETIC_LOG_NAMES = Object.keys(VARIANTS) as SyntheticLogName[]

/** What the tool would have recorded, without the steps. */
export function syntheticLog(name: SyntheticLogName): ToolLogEntry[] {
    const entries: ToolLogEntry[] = []
    const record = (ms: number, event: ToolLogEvent) =>
        entries.push({
            seq: entries.length,
            at: WALL_CLOCK + Math.round(ms),
            ms,
            ...event,
        })
    let signal: NoteSignal = NOTE_SIGNAL_START
    let phaseStart = 0
    let previous: number | null = null

    record(0, {
        kind: 'run',
        runId: `synthetic-${name}`,
        machineId: 'synthetic',
        version: '0.0.0',
        system: 'synthetic',
        sessionId: null,
    })
    record(0, { kind: 'signal-start', why: 'screen-loaded' })
    record(0, { kind: 'song', song: SONG })

    for (const { ms, hex } of VARIANTS[name]()) {
        const read = readDatagram(signal, hex)

        signal = read.signal
        phaseStart = read.reading.part === 1 ? ms : phaseStart
        record(ms, {
            kind: 'datagram',
            length: hex.length / 2,
            hex,
            from: '127.0.0.1',
            phaseMs: ms - phaseStart,
            pauseMs: previous === null ? null : ms - previous,
            ...read.reading,
        })
        previous = ms
    }

    return entries
}
