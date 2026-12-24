import { expect, test } from 'vitest'
import { expiryLabel } from './expiry-label'

const DAY_MS = 24 * 60 * 60 * 1000

test('says how long an invitation still stands', () => {
    expect(expiryLabel(2 * DAY_MS, 0)).toBe('Expires in 2 days')
    expect(expiryLabel(DAY_MS, 1)).toBe('Expires within a day')
    expect(expiryLabel(DAY_MS, DAY_MS)).toBe('Expired')
})
