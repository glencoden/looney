import type { TextBound } from '../text-bound'

export const SESSION_TITLE: TextBound = {
    field: 'sessionTitle',
    maxLength: 120,
    required: true,
}

/** A session nobody has ended ends by itself this long after its start. */
export const SESSION_MAX_MS = 12 * 60 * 60 * 1000

export type SessionState = 'not-started' | 'running' | 'ended'

/** `endedAt` is null as long as nobody has ended the session. */
export function sessionStateAt(
    { startsAt, endedAt }: { startsAt: number; endedAt: number | null },
    now: number
): SessionState {
    if (endedAt !== null) {
        return 'ended'
    }

    return startsAt > now ? 'not-started' : 'running'
}

const YEAR_MS = 366 * 24 * 60 * 60 * 1000

/** Rejects what a mistyped date yields. */
export function isSessionStart(startsAt: number, now: number): boolean {
    return (
        Number.isInteger(startsAt) &&
        startsAt > now - SESSION_MAX_MS &&
        startsAt < now + 2 * YEAR_MS
    )
}
