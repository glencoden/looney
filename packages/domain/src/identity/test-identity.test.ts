import { expect, test } from 'vitest'
import {
    isTestIdentityEmail,
    testIdentityEmail,
    testRunOf,
} from './test-identity'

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

test('names the run of an address, and none for one a shorter name would match', () => {
    expect(testRunOf(testIdentityEmail('run-1a2b3c4d.admin'))).toBe(
        'run-1a2b3c4d'
    )
    expect(testRunOf(testIdentityEmail('run-1'))).toBeNull()
    expect(testRunOf(testIdentityEmail('1'))).toBeNull()
    expect(testRunOf('looney.run-1a2b3c4d@band.test')).toBeNull()
})
