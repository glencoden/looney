import { expect, test } from 'vitest'
import { parseLegacyJoinSecret } from './legacy-join-secret'

test.each([
    [' abc-123 ', 'abc-123'],
    ['https://sing.example.com/start/abc-123', 'abc-123'],
    ['sing.example.com/start/abc-123/?x=1', 'abc-123'],
    ['', ''],
    ['https://sing.example.com', null],
    ['two words', null],
])('reads %j as %j', (typed, secret) => {
    expect(parseLegacyJoinSecret(typed)).toBe(secret)
})
