export const MEMBERSHIP_INVITATION_STATUSES = [
    'pending',
    'accepted',
    'revoked',
] as const

export const INVITATION_VALID_DAYS = 14

const DAY_MS = 24 * 60 * 60 * 1000

export function invitationExpiryFrom(now: number): number {
    return now + INVITATION_VALID_DAYS * DAY_MS
}

/**
 * Counts a day that has begun as a whole one. Zero once it has expired, and
 * never more than an invitation is given, should the reader's clock be behind.
 */
export function invitationDaysLeft(expiresAt: number, now: number): number {
    const daysLeft = Math.ceil((expiresAt - now) / DAY_MS)

    return Math.min(INVITATION_VALID_DAYS, Math.max(0, daysLeft))
}

export function isInvitationExpired(expiresAt: number, now: number): boolean {
    return expiresAt <= now
}
