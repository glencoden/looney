import {
    formatLogEntry,
    type ToolLogEntry,
    type ToolLogEvent,
} from '@looney/domain/stage'
import { appendFileSync, mkdirSync } from 'node:fs'
import { appendFile, readdir, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import type { Clock } from './performance'

const FLUSH_MS = 250
const MESSAGE_LENGTH = 2000

export type LogFileOptions = {
    directory: string
    run: { runId: string; machineId: string; version: string; system: string }
    clock: Clock
    fileBytes?: number
    fileCount?: number
    onProblem?: (error: unknown) => void
}

/** The log files of a directory, oldest first. */
export async function listLogFiles(directory: string): Promise<string[]> {
    const names = await readdir(directory)

    return names.filter((name) => name.endsWith('.jsonl')).sort()
}

/**
 * Writes the log of one run, a line per entry, into files of bounded size and
 * number. Recording only puts the entry in memory: the disk is reached a moment
 * later and never waited for.
 */
export class LogFile {
    private seq = 0
    private waiting = ''
    private writing = Promise.resolve()
    private timer: ReturnType<typeof setTimeout> | undefined
    private fileIndex = 0
    private fileSize = 0
    private fileName = ''
    private sessionId: string | null = null

    private readonly fileBytes: number
    private readonly fileCount: number
    private readonly startedAt: string

    constructor(private readonly options: LogFileOptions) {
        this.fileBytes = options.fileBytes ?? 5_000_000
        this.fileCount = options.fileCount ?? 40
        this.startedAt = new Date(options.clock.now())
            .toISOString()
            .replace(/[:.]/g, '-')
        mkdirSync(options.directory, { recursive: true })
        this.beginFile()
    }

    get path(): string {
        return join(this.options.directory, this.fileName)
    }

    record = (event: ToolLogEvent): number => {
        const seq = this.write(event)

        if (event.kind === 'session') {
            this.sessionId = event.sessionId
        }

        if (this.fileSize > this.fileBytes) {
            this.flush()
            this.beginFile()
        }

        return seq
    }

    recordError(where: string, error: unknown) {
        this.record({
            kind: 'error',
            where,
            message: String(
                error instanceof Error ? (error.stack ?? error) : error
            ).slice(0, MESSAGE_LENGTH),
        })
    }

    /** Resolves when everything recorded so far is on disk. */
    flush(): Promise<void> {
        clearTimeout(this.timer)
        this.timer = undefined

        const { path, waiting } = this

        this.waiting = ''

        if (waiting !== '') {
            this.writing = this.writing
                .then(() => appendFile(path, waiting))
                .catch((error) => this.options.onProblem?.(error))
        }

        return this.writing
    }

    /** For the last moment of the process, which waits for nothing else. */
    flushAtExit() {
        clearTimeout(this.timer)

        if (this.waiting !== '') {
            appendFileSync(this.path, this.waiting)
            this.waiting = ''
        }
    }

    private write(event: ToolLogEvent): number {
        const { clock } = this.options
        const entry: ToolLogEntry = {
            seq: this.seq,
            at: clock.now(),
            ms: Math.round(clock.ms() * 100) / 100,
            ...event,
        }
        const line = formatLogEntry(entry)

        this.seq += 1
        this.waiting += line
        this.fileSize += line.length
        this.timer ??= setTimeout(() => void this.flush(), FLUSH_MS)

        return entry.seq
    }

    private beginFile() {
        const { run, onProblem } = this.options

        this.fileIndex += 1
        this.fileSize = 0
        this.fileName = `${this.startedAt}-${run.runId.slice(0, 8)}-${String(this.fileIndex).padStart(4, '0')}.jsonl`
        this.write({ kind: 'run', ...run, sessionId: this.sessionId })
        this.prune().catch((error) => onProblem?.(error))
    }

    private async prune() {
        const { directory } = this.options
        const names = await listLogFiles(directory)

        for (const name of names.slice(0, -this.fileCount)) {
            await unlink(join(directory, name))
        }
    }
}
