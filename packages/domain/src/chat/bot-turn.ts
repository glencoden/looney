const SECOND_MS = 1000
const MINUTE_MS = 60 * SECOND_MS

/** A conversation that has paused this long has probably come to its point. */
const QUIET_MS = 60 * SECOND_MS

/** One that never pauses is read this long after its first unread message. */
const LONGEST_WAIT_MS = 5 * MINUTE_MS

/** What one turn reads at most. The rest waits for the next one. */
export const FRESH_MESSAGES_PER_TURN = 60
export const EARLIER_MESSAGES_PER_TURN = 30

/** Of one organization, over all its groups. */
export const BOT_TURNS_PER_DAY = 25

/** Bounds what one conversation can change before a person looks. */
export const BOT_CALLS_PER_TURN = 15

const RETRY_AFTER_MS = [2 * MINUTE_MS, 15 * MINUTE_MS]

/** Every new message puts the turn off, up to the longest wait. */
export function turnDueAt(waitingSince: number, now: number): number {
    return Math.min(now + QUIET_MS, waitingSince + LONGEST_WAIT_MS)
}

/** Null once the messages of a turn that keeps failing are given up. */
export function retryDelayAfter(attempt: number): number | null {
    return RETRY_AFTER_MS[attempt - 1] ?? null
}
