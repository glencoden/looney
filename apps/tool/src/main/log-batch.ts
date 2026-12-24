import {
    MAX_LOG_BATCH_LENGTH,
    parseLog,
    type LogEntryOf,
} from '@looney/domain/stage'

/** Whose entries follow at a place in a log file. */
export type LogContext = {
    run: Pick<
        LogEntryOf<'run'>,
        'runId' | 'machineId' | 'version' | 'system'
    > | null
    sessionId: string | null
}

export type LogBatch = {
    /** Null where there is nothing to send, only bytes to pass over. */
    upload: {
        runId: string
        machineId: string
        version: string
        system: string
        sessionId: string | null
        log: string
    } | null
    /** Behind the entry with this `seq`, or behind everything read. */
    end: (storedUntilSeq?: number) => { bytes: number; context: LogContext }
}

const LINE_BREAK = 10

/**
 * Cuts the next stretch to upload off a log file: whole lines, of one session,
 * and no more than the backend takes. Null while no line is complete.
 */
export function nextLogBatch(
    unread: Buffer,
    context: LogContext
): LogBatch | null {
    const lines: { seq: number | null; end: number; context: LogContext }[] = []
    let { run, sessionId } = context
    let begin = 0

    for (;;) {
        const lineBreak = unread.indexOf(LINE_BREAK, begin)
        const end = lineBreak + 1

        if (
            lineBreak === -1 ||
            (end > MAX_LOG_BATCH_LENGTH && lines.length > 0)
        ) {
            break
        }

        const [entry] = parseLog(unread.toString('utf8', begin, end))

        if (entry?.kind === 'run') {
            const { runId, machineId, version, system } = entry

            run = { runId, machineId, version, system }
        }

        if (entry?.kind === 'run' || entry?.kind === 'session') {
            if (lines.length > 0 && entry.sessionId !== sessionId) {
                break
            }

            sessionId = entry.sessionId
        }

        lines.push({
            seq: entry?.seq ?? null,
            end,
            context: { run, sessionId },
        })
        begin = end
    }

    const last = lines.at(-1)

    if (!last) {
        return null
    }

    const hasEntries = lines.some(({ seq }) => seq !== null)
    const isTooLong = last.end > MAX_LOG_BATCH_LENGTH

    return {
        upload:
            run && hasEntries && !isTooLong
                ? {
                      ...run,
                      sessionId,
                      log: unread.toString('utf8', 0, last.end),
                  }
                : null,
        end: (storedUntilSeq = Infinity) => {
            const line =
                lines.findLast(
                    ({ seq }) => seq === null || seq <= storedUntilSeq
                ) ?? last

            return { bytes: line.end, context: line.context }
        },
    }
}
