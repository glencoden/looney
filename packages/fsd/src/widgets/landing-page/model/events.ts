import type { PublicEvent } from './content'

const PAST_EVENTS_SHOWN = 3

/** What is still to come, the next one first, and the latest of what was. */
export function splitEvents<Event extends Pick<PublicEvent, 'date'>>(
    events: readonly Event[],
    today: string
): { upcoming: Event[]; past: Event[] } {
    const byDate = [...events].sort((a, b) => a.date.localeCompare(b.date))

    return {
        upcoming: byDate.filter(({ date }) => date >= today),
        past: byDate
            .filter(({ date }) => date < today)
            .reverse()
            .slice(0, PAST_EVENTS_SHOWN),
    }
}
