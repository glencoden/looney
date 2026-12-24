const pad = (value: number) => String(value).padStart(2, '0')

/** The time left as a clock that never goes below zero: `1:05:09`, `05:09`. */
export function countdown(ms: number): string {
    const seconds = Math.max(0, Math.ceil(ms / 1000))
    const hours = Math.floor(seconds / 3600)
    const rest = `${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`

    return hours > 0 ? `${hours}:${rest}` : rest
}
