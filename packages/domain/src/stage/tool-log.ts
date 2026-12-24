import type { DatagramReading } from './note-signal'
import type { LyricsPlace, StepDirection } from './lyrics-place'

/**
 * What the tool records, one entry per line of JSON. The same lines are its
 * file on disk, what it uploads, what the diagnostics are read from and what a
 * replay plays.
 */
export type ToolLogEntry = {
    /** Counts the entries of one run of the tool, without holes. */
    seq: number
    /** Epoch milliseconds, by the tool's wall clock. */
    at: number
    /** Milliseconds since the run began, by a clock nobody sets. */
    ms: number
} & ToolLogEvent

/** Each of these gave the old relay a new socket, and with it a new count. */
export type SignalStart = 'port-opened' | 'screen-loaded' | 'auto-lyrics-on'

export const STEP_CAUSES = ['note', 'key', 'reset'] as const

/** `reset` is a jump back to the start of the lyrics. */
export type StepCause = (typeof STEP_CAUSES)[number]

export type LoggedSong = {
    /** Null for one picked by key. */
    lipId: string | null
    songId: string
    artist: string
    title: string
    /** As they were on screen, whatever becomes of the song later. */
    lyrics: string
}

export type ToolLogEvent =
    /** Also at the head of every further file, so that each stands alone. */
    | {
          kind: 'run'
          runId: string
          machineId: string
          version: string
          system: string
          sessionId: string | null
      }
    | ({
          kind: 'datagram'
          length: number
          hex: string
          from: string
          /** Since the first datagram of its phase. */
          phaseMs: number
          /** Since the song's previous datagram. Null for its first, and without a song. */
          pauseMs: number | null
      } & DatagramReading)
    /** The count of datagrams started over. */
    | { kind: 'signal-start'; why: SignalStart }
    | { kind: 'auto-lyrics'; isOn: boolean }
    | {
          kind: 'step'
          cause: StepCause
          direction: StepDirection | null
          /** The datagram that caused it. */
          datagramSeq: number | null
          /** Null where the lyrics had no further syllable, or none showed. */
          place: LyricsPlace | null
      }
    | { kind: 'song'; song: LoggedSong | null }
    | {
          kind: 'session'
          sessionId: string | null
          title: string | null
          isOnline: boolean
          isListening: boolean
      }
    | { kind: 'screen'; name: string }
    | { kind: 'connection'; isOnline: boolean }
    | {
          kind: 'udp'
          isListening: boolean
          address: string
          port: number
          problem: string | null
      }
    | { kind: 'error'; where: string; message: string }

export type LogEntryOf<Kind extends ToolLogEvent['kind']> = Extract<
    ToolLogEntry,
    { kind: Kind }
>

/** A batch of a log to upload is no longer than this. */
export const MAX_LOG_BATCH_LENGTH = 200_000

/** With its line break. */
export function formatLogEntry(entry: ToolLogEntry): string {
    return `${JSON.stringify(entry)}\n`
}

function parseLogLine(line: string): ToolLogEntry | null {
    try {
        const entry = JSON.parse(line)

        return typeof entry?.kind === 'string' &&
            Number.isInteger(entry.seq) &&
            Number.isFinite(entry.at) &&
            Number.isFinite(entry.ms)
            ? entry
            : null
    } catch {
        return null
    }
}

/** Leaves out what is no entry, such as a line cut off by a power failure. */
export function parseLog(text: string): ToolLogEntry[] {
    return text
        .split('\n')
        .map(parseLogLine)
        .filter((entry) => entry !== null)
}
