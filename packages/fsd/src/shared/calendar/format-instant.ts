/** Where the reader is, `Fri 15 Jan, 20:00`. Other years than this are named. */
export function formatInstant(instant: number, now = Date.now()): string {
    const date = new Date(instant)
    const isThisYear = date.getFullYear() === new Date(now).getFullYear()

    const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short' })
    const dayAndTime = new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'short',
        ...(!isThisYear && { year: 'numeric' }),
        hour: '2-digit',
        minute: '2-digit',
    })

    return `${weekday.format(date)} ${dayAndTime.format(date)}`
}
