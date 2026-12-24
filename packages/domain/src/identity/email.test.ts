import { expect, test } from 'vitest'
import { isEmailAddress } from './email'

test.each(['ada@band.test', 'ada+drums@mail.band.test'])(
    'takes %s for an address',
    (email) => {
        expect(isEmailAddress(email)).toBe(true)
    }
)

test.each([
    '',
    'ada',
    'ada@band',
    'ada@.test',
    'ada@band.test, bob@band.test',
    `${'a'.repeat(250)}@band.test`,
])('does not take "%s" for an address', (email) => {
    expect(isEmailAddress(email)).toBe(false)
})
