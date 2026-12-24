import { refusalCodeOf } from '@looney/domain/refusal'
import { ConvexError } from 'convex/values'
import { open } from 'node:fs/promises'
import { join } from 'node:path'
import { isKeyRefusal } from './feed'
import { nextLogBatch, type LogBatch, type LogContext } from './log-batch'
import { listLogFiles } from './log-file'

const READ_BYTES = 1_000_000

/** A stretch the backend keeps turning down is given up, so that the next gets through. */
const MAX_FAILURES = 5

/** How far the log files have been uploaded. */
export type UploadPlace = { file: string; offset: number; context: LogContext }

export type LogUploadDeps = {
    directory: string
    send: (
        upload: NonNullable<LogBatch['upload']>
    ) => Promise<{ storedUntilSeq: number }>
    place: UploadPlace | null
    keepPlace: (place: UploadPlace) => void
    onProblem: (error: unknown) => void
}

/**
 * Sends the log files piece by piece, reading them from the disk like anyone
 * else would. The place it has reached outlives the process, so an evening
 * without a connection is sent on the next occasion.
 */
export class LogUpload {
    private place: UploadPlace | null
    private isRunning = false
    private failures = 0

    constructor(private readonly deps: LogUploadDeps) {
        this.place = deps.place
    }

    /** Sends what there is. Resolves once done or cut off, and never rejects. */
    async run(): Promise<void> {
        if (this.isRunning) {
            return
        }

        this.isRunning = true

        try {
            while (await this.sendNext()) {
                // Until nothing is left.
            }
        } catch (error) {
            this.handleFailure(error)
        } finally {
            this.isRunning = false
        }
    }

    private async sendNext(): Promise<boolean> {
        const files = await listLogFiles(this.deps.directory)
        const place = this.placeIn(files)

        if (!place) {
            return false
        }

        const batch = nextLogBatch(
            await readFrom(join(this.deps.directory, place.file), place.offset),
            place.context
        )

        if (!batch) {
            const nextFile = files[files.indexOf(place.file) + 1]

            // A new file begins with its run, and so with its own context.
            if (nextFile) {
                this.moveTo(beginningOf(nextFile))
            }

            return nextFile !== undefined
        }

        const stored = batch.upload && (await this.deps.send(batch.upload))
        const { bytes, context } = batch.end(stored?.storedUntilSeq)

        this.moveTo({
            file: place.file,
            offset: place.offset + bytes,
            context,
        })

        return true
    }

    private handleFailure(error: unknown) {
        // Not an answer of the backend, or one that says to wait.
        const isTurnedDown =
            error instanceof Error &&
            !(error instanceof TypeError) &&
            !isKeyRefusal(error) &&
            !(
                error instanceof ConvexError &&
                refusalCodeOf(error.data) === 'RATE_LIMITED'
            )

        if (!isTurnedDown) {
            return
        }

        this.failures += 1

        if (this.failures >= MAX_FAILURES) {
            this.failures = 0
            this.deps.onProblem(error)
            void this.skip()
        }
    }

    private async skip() {
        const place = this.place

        if (place) {
            const batch = nextLogBatch(
                await readFrom(
                    join(this.deps.directory, place.file),
                    place.offset
                ),
                place.context
            )

            if (batch) {
                const { bytes, context } = batch.end()

                this.moveTo({
                    file: place.file,
                    offset: place.offset + bytes,
                    context,
                })
            }
        }
    }

    private placeIn(files: string[]): UploadPlace | null {
        if (this.place && files.includes(this.place.file)) {
            return this.place
        }

        // Its file has made room for newer ones.
        const next = files.find((file) => !this.place || file > this.place.file)

        this.place = next ? beginningOf(next) : null

        return this.place
    }

    private moveTo(place: UploadPlace) {
        this.failures = 0
        this.place = place
        this.deps.keepPlace(place)
    }
}

const beginningOf = (file: string): UploadPlace => ({
    file,
    offset: 0,
    context: { run: null, sessionId: null },
})

async function readFrom(path: string, offset: number): Promise<Buffer> {
    const file = await open(path)

    try {
        const { buffer, bytesRead } = await file.read({
            buffer: Buffer.alloc(READ_BYTES),
            position: offset,
        })

        return buffer.subarray(0, bytesRead)
    } finally {
        await file.close()
    }
}
