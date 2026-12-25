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

const TEST_RUN = /^looney\.(run-[a-z0-9]{8,})[.+]/

/**
 * The run of the end-to-end suite an address was made for: `run-1a2b3c4d` of
 * `looney.run-1a2b3c4d.admin+e2e@example.com`. Everything the run creates
 * carries that name, and purging the address deletes it all.
 */
export function testRunOf(email: string): string | null {
    return isTestIdentityEmail(email)
        ? (TEST_RUN.exec(email)?.[1] ?? null)
        : null
}
