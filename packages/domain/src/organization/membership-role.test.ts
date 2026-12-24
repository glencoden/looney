import { expect, test } from 'vitest'
import { isLastAdmin } from './membership-role'

const admin = { role: 'admin' } as const
const otherAdmin = { role: 'admin' } as const
const member = { role: 'member' } as const

test('only an admin without another admin is the last one', () => {
    expect(isLastAdmin([admin, member], admin)).toBe(true)
    expect(isLastAdmin([admin, member], member)).toBe(false)
    expect(isLastAdmin([admin, otherAdmin], admin)).toBe(false)
})
