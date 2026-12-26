export type Log = (
    event: string,
    details?: Record<string, string | number | boolean | null>
) => void

/** One line of JSON per event. What is written in the chat never gets here. */
export const log: Log = (event, details) =>
    console.log(
        JSON.stringify({ at: new Date().toISOString(), event, ...details })
    )
