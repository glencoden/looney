import { expect, test } from 'vitest'
import { isSessionStart, SESSION_MAX_MS, sessionStateAt } from './session'

test.each([
    [{ startsAt: 11, endedAt: null }, 'not-started'],
    [{ startsAt: 10, endedAt: null }, 'running'],
    [{ startsAt: 5, endedAt: 8 }, 'ended'],
] as const)('%j is %s at 10', (session, state) => {
    expect(sessionStateAt(session, 10)).toBe(state)
})

test('starts within reach of now', () => {
    const now = Date.parse('2027-01-15T20:00Z')

    expect(isSessionStart(now, now)).toBe(true)
    expect(isSessionStart(Date.parse('2027-12-31'), now)).toBe(true)
    expect(isSessionStart(now - SESSION_MAX_MS, now)).toBe(false)
    expect(isSessionStart(Date.parse('2202-01-01'), now)).toBe(false)
    expect(isSessionStart(NaN, now)).toBe(false)
    expect(isSessionStart(now + 0.5, now)).toBe(false)
})
