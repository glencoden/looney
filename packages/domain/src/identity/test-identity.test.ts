import { expect, test } from 'vitest'
import { isTestIdentityEmail, testIdentityEmail } from './test-identity'

test('recognises the addresses it mints', () => {
    expect(isTestIdentityEmail(testIdentityEmail('Epic1.a-b_2'))).toBe(true)
})

test.each([
    'looney@simonmeyer.de',
    'looney.1@example.com',
    'looney.+e2e@example.com',
    'other.1+e2e@example.com',
    'looney.1+e2e@example.com.evil.test',
    'x looney.1+e2e@example.com',
    'looney.a@b+e2e@example.com',
])('does not take %s for a test identity', (email) => {
    expect(isTestIdentityEmail(email)).toBe(false)
})
