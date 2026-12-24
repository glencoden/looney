import { parseLyrics } from '@looney/domain/catalog'
import {
    isTornPhase,
    syllableAt,
    type LogEntryOf,
    type StepCause,
    type ToolLogEntry,
} from '@looney/domain/stage'

export type TimelineNote = {
    seq: number
    /** Milliseconds since the song came on, as everywhere here. */
    from: number
    /** Null where the note never ended. */
    until: number | null
    isTorn: boolean
    isMismatch: boolean
    /** The datagrams counted as this note. */
    datagrams: LogEntryOf<'datagram'>[]
}

export type TimelineStep = {
    seq: number
    at: number
    cause: StepCause
    isBack: boolean
    /** The syllable it lit, empty for a pause, null where it moved nothing. */
    syllable: string | null
}

export type SongTimeline = {
    notes: TimelineNote[]
    steps: TimelineStep[]
    duration: number
}

/** Pairs what the tool heard with what it showed, during one song. */
export function songTimeline(
    log: readonly ToolLogEntry[],
    { fromSeq, untilSeq }: { fromSeq: number; untilSeq: number | null }
): SongTimeline {
    const entries = log.filter(
        ({ seq }) => seq >= fromSeq && (untilSeq === null || seq < untilSeq)
    )
    const start = entries[0]?.ms ?? 0
    const notes: TimelineNote[] = []
    const steps: TimelineStep[] = []
    let lines = parseLyrics('')

    for (const entry of entries) {
        const at = entry.ms - start

        if (entry.kind === 'song') {
            lines = parseLyrics(entry.song?.lyrics ?? '')
        } else if (entry.kind === 'step') {
            steps.push({
                seq: entry.seq,
                at,
                cause: entry.cause,
                isBack: entry.direction === 'previous',
                syllable: entry.place && syllableAt(lines, entry.place),
            })
        } else if (entry.kind === 'datagram') {
            addDatagram(notes, entry, at)
        }
    }

    const last = Math.max(
        0,
        ...notes.map(({ from, until }) => until ?? from),
        ...steps.map((step) => step.at)
    )

    return {
        notes,
        steps,
        duration: last,
    }
}

function addDatagram(
    notes: TimelineNote[],
    entry: LogEntryOf<'datagram'>,
    at: number
) {
    const isFirst = entry.phase === 'begin' && entry.part === 1

    if (isFirst || notes.length === 0) {
        notes.push({
            seq: entry.seq,
            from: at,
            until: null,
            isTorn: false,
            isMismatch: false,
            datagrams: [],
        })
    }

    const note = notes.at(-1)!

    note.datagrams.push(entry)
    note.isTorn ||= isTornPhase(entry)
    note.isMismatch ||= entry.isMismatch

    if (entry.phase === 'end' && entry.part === 3) {
        note.until = at
    }
}

export type TimelineRow = {
    from: number
    notes: TimelineNote[]
    steps: TimelineStep[]
}

/** Cuts a timeline into rows of equal length. Rows in which nothing happened are left out. */
export function timelineRows(
    { notes, steps, duration }: SongTimeline,
    rowMs: number
): TimelineRow[] {
    const rows: TimelineRow[] = Array.from(
        { length: Math.floor(duration / rowMs) + 1 },
        (_, index) => ({ from: index * rowMs, notes: [], steps: [] })
    )
    const rowAt = (at: number) => rows[Math.floor(at / rowMs)]

    notes.forEach((note) => rowAt(note.from)?.notes.push(note))
    steps.forEach((step) => rowAt(step.at)?.steps.push(step))

    return rows.filter((row) => row.notes.length + row.steps.length > 0)
}
