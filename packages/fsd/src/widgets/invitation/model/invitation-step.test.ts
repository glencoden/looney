import { expect, test } from 'vitest'
import { invitationStep, type Visitor } from './invitation-step'

const invitation = {
    status: 'pending' as const,
    organizationName: 'Band',
    email: 'ada@band.test',
    expiresAt: 100,
}

const signedInAs = (email: string | null): Visitor => ({
    status: 'signed-in',
    email,
})
const signedOut: Visitor = { status: 'signed-out' }

const stepOf = (...args: Parameters<typeof invitationStep>) =>
    invitationStep(...args).step

test('an invitation that no longer stands says so to everyone', () => {
    expect(stepOf(undefined, signedOut, 0)).toBe('loading')
    expect(stepOf(null, signedOut, 0)).toBe('missing')
    expect(stepOf({ status: 'accepted' }, signedOut, 0)).toBe('accepted')
    expect(stepOf(invitation, signedInAs('ada@band.test'), 100)).toBe('expired')
})

test('only the invited address accepts', () => {
    expect(stepOf(invitation, { status: 'unknown' }, 0)).toBe('loading')
    expect(stepOf(invitation, signedOut, 0)).toBe('sign-in')
    expect(stepOf(invitation, signedInAs('Ada@band.test'), 0)).toBe('accept')
    expect(stepOf(invitation, signedInAs('bob@band.test'), 0)).toBe(
        'other-account'
    )
    expect(stepOf(invitation, signedInAs(null), 0)).toBe('other-account')
})
