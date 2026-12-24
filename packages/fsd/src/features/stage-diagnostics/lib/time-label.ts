const two = (value: number) => String(value).padStart(2, '0')

/** A time within a song, `1:05`, or `1:05.032` where it has to be exact. */
export function timeLabel(ms: number, isExact = false): string {
    const minutes = Math.floor(ms / 60_000)
    const seconds = Math.floor(ms / 1000) % 60
    const rest = isExact
        ? `.${String(Math.floor(ms % 1000)).padStart(3, '0')}`
        : ''

    return `${minutes}:${two(seconds)}${rest}`
}
