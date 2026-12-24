import { expect, test } from 'vitest'
import { userLabel } from './user-label'

const email = 'ada@band.test'

test('is the name, or the email where the name is blank', () => {
    expect(userLabel({ name: 'Ada', email })).toBe('Ada')
    expect(userLabel({ name: ' ', email })).toBe(email)
})
