/**
 * What the start field holds before anyone changes it, as `datetime-local`
 * writes it: now, or the evening of an event that is still to come.
 */
export function defaultStart(now: string, eventDate: string | null): string {
    const today = now.slice(0, 10)

    return eventDate !== null && eventDate > today ? `${eventDate}T20:00` : now
}
