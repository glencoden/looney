const format = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
})

/** Where the reader is, `20:15`. */
export const timeOfDay = (instant: number) => format.format(instant)
