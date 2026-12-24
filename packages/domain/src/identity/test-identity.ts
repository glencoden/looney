// Decides which sign-in codes are stored readable and which people may be
// purged, so it matches only addresses nobody can own: example.com is
// reserved and receives no mail.
const TEST_IDENTITY_EMAIL = /^looney\.[a-z0-9._-]+\+e2e@example\.com$/

export function testIdentityEmail(stamp: string | number): string {
    return `looney.${stamp}+e2e@example.com`.toLowerCase()
}

/** Expects a normalized address. */
export function isTestIdentityEmail(email: string): boolean {
    return TEST_IDENTITY_EMAIL.test(email)
}
