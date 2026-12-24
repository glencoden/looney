const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const two = (value: number) => String(value).padStart(2, '0')

/** `4:07`, `1:04:07`, `2 d 4:07:00`. Never below zero, as clocks differ. */
export function stopwatch(duration: number): string {
    const seconds = Math.max(0, Math.floor(duration / SECOND))
    const days = Math.floor(seconds / 86400)
    const hours = Math.floor(seconds / 3600) % 24
    const minutes = Math.floor(seconds / 60) % 60
    const time =
        days + hours > 0
            ? `${hours}:${two(minutes)}:${two(seconds % 60)}`
            : `${minutes}:${two(seconds % 60)}`

    return days > 0 ? `${days} d ${time}` : time
}

/** How long a lip has waited, `now`, `12 min`, `1 h 05`. */
export function waitingTime(duration: number): string {
    if (duration < MINUTE) {
        return 'now'
    }

    if (duration < HOUR) {
        return `${Math.floor(duration / MINUTE)} min`
    }

    return duration < DAY
        ? `${Math.floor(duration / HOUR)} h ${two(Math.floor(duration / MINUTE) % 60)}`
        : `${Math.floor(duration / DAY)} d`
}
