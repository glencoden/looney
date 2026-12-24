import { expect, test } from 'vitest'
import {
    INVITATION_VALID_DAYS,
    invitationDaysLeft,
    invitationExpiryFrom,
    isInvitationExpired,
} from './membership-invitation'

const NOW = 1_000_000
const EXPIRY = invitationExpiryFrom(NOW)

test('expires at its last instant', () => {
    expect(isInvitationExpired(EXPIRY, EXPIRY - 1)).toBe(false)
    expect(isInvitationExpired(EXPIRY, EXPIRY)).toBe(true)
})

test('has days left exactly as long as it stands', () => {
    expect(invitationDaysLeft(EXPIRY, NOW)).toBe(INVITATION_VALID_DAYS)
    expect(invitationDaysLeft(EXPIRY, NOW - 1)).toBe(INVITATION_VALID_DAYS)
    expect(invitationDaysLeft(EXPIRY, NOW + 1)).toBe(INVITATION_VALID_DAYS)
    expect(invitationDaysLeft(EXPIRY, EXPIRY - 1)).toBe(1)
    expect(invitationDaysLeft(EXPIRY, EXPIRY)).toBe(0)
    expect(invitationDaysLeft(EXPIRY, EXPIRY + 1)).toBe(0)
})
