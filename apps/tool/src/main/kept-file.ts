import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

const DELAY_MS = 500

/**
 * A value that outlives the process, as JSON. Written whole into a file beside
 * it first, so that a power failure leaves the old one or the new one.
 */
export class KeptFile<Value extends object> {
    value: Value
    private timer: ReturnType<typeof setTimeout> | undefined
    private writing = Promise.resolve()

    constructor(
        private readonly path: string,
        empty: Value,
        private readonly onProblem: (error: unknown) => void
    ) {
        mkdirSync(dirname(path), { recursive: true })
        this.value = { ...empty, ...readJson(path) }
    }

    change(change: Partial<Value>) {
        this.value = { ...this.value, ...change }
        this.timer ??= setTimeout(() => {
            this.timer = undefined
            this.writing = this.writing.then(() => this.write())
        }, DELAY_MS)
    }

    flushAtExit() {
        if (this.timer) {
            clearTimeout(this.timer)
            this.timer = undefined
            writeFileSync(this.path, JSON.stringify(this.value))
        }
    }

    private async write() {
        const beside = `${this.path}.new`

        try {
            await writeFile(beside, JSON.stringify(this.value))
            await rename(beside, this.path)
        } catch (error) {
            this.onProblem(error)
        }
    }
}

function readJson(path: string): object {
    try {
        const value: unknown = JSON.parse(readFileSync(path, 'utf8'))

        return typeof value === 'object' && value !== null ? value : {}
    } catch {
        return {}
    }
}
