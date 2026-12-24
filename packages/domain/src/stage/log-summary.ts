import { DATAGRAMS_PER_PHASE } from './note-signal'
import type { LogEntryOf, StepCause, ToolLogEntry } from './tool-log'

/**
 * The datagrams of one phase leave the plugin together. Spread over more
 * than this, they were most likely counted across two notes: the trace a lost or
 * doubled datagram leaves.
 */
export const TORN_PHASE_MS = 50

/** Longer than any rest between two sung words, so an instrumental part or a silent plugin. */
export const LONG_PAUSE_MS = 5000

export type LogSummary = {
    datagrams: number
    /** Begins completed, each of which asked for a step. */
    notes: number
    mismatches: number
    /** Phases whose datagrams did not arrive together. */
    tornPhases: number
    /** Long pauses of the signal within a song. */
    pauses: number
    longestPauseMs: number
    steps: Record<StepCause, number>
    /** Notes that moved nothing, as no lyrics showed or they had ended. */
    idleNotes: number
    errors: number
    disconnects: number
}

export const EMPTY_LOG_SUMMARY: LogSummary = {
    datagrams: 0,
    notes: 0,
    mismatches: 0,
    tornPhases: 0,
    pauses: 0,
    longestPauseMs: 0,
    steps: { note: 0, key: 0, reset: 0 },
    idleNotes: 0,
    errors: 0,
    disconnects: 0,
}

export function summarizeLog(entries: readonly ToolLogEntry[]): LogSummary {
    const summary = {
        ...EMPTY_LOG_SUMMARY,
        steps: { ...EMPTY_LOG_SUMMARY.steps },
    }

    for (const entry of entries) {
        if (entry.kind === 'datagram') {
            summary.datagrams += 1
            summary.notes += Number(entry.isStep)
            summary.mismatches += Number(entry.isMismatch)
            summary.tornPhases += Number(isTornPhase(entry))
            summary.pauses += Number((entry.pauseMs ?? 0) > LONG_PAUSE_MS)
            summary.longestPauseMs = Math.max(
                summary.longestPauseMs,
                entry.pauseMs ?? 0
            )
        } else if (entry.kind === 'step') {
            if (entry.place) {
                summary.steps[entry.cause] += 1
            } else if (entry.cause === 'note') {
                summary.idleNotes += 1
            }
        } else if (entry.kind === 'error') {
            summary.errors += 1
        } else if (entry.kind === 'connection' && !entry.isOnline) {
            summary.disconnects += 1
        }
    }

    return summary
}

export function isTornPhase({
    part,
    phaseMs,
}: Pick<LogEntryOf<'datagram'>, 'part' | 'phaseMs'>): boolean {
    return part === DATAGRAMS_PER_PHASE && phaseMs > TORN_PHASE_MS
}

export function addLogSummaries(a: LogSummary, b: LogSummary): LogSummary {
    return {
        datagrams: a.datagrams + b.datagrams,
        notes: a.notes + b.notes,
        mismatches: a.mismatches + b.mismatches,
        tornPhases: a.tornPhases + b.tornPhases,
        pauses: a.pauses + b.pauses,
        longestPauseMs: Math.max(a.longestPauseMs, b.longestPauseMs),
        steps: {
            note: a.steps.note + b.steps.note,
            key: a.steps.key + b.steps.key,
            reset: a.steps.reset + b.steps.reset,
        },
        idleNotes: a.idleNotes + b.idleNotes,
        errors: a.errors + b.errors,
        disconnects: a.disconnects + b.disconnects,
    }
}
