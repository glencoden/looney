import type { api } from '@looney/api/convex'
import { normalizeEmail } from '@looney/domain/identity'
import { isInvitationExpired } from '@looney/domain/organization'
import type { FunctionReturnType } from 'convex/server'

type InvitationView = FunctionReturnType<
    typeof api.organization.membershipInvitation.bySecret
>

export type Visitor =
    | { status: 'unknown' | 'signed-out' }
    /** Null for a sign-in session that has no user row. */
    | { status: 'signed-in'; email: string | null }

type Pending = Extract<InvitationView, { status: 'pending' }>

export type InvitationStep =
    | { step: 'loading' | 'missing' | 'accepted' }
    | {
          step: 'expired' | 'sign-in' | 'other-account' | 'accept'
          invitation: Pending
      }

/** Undefined is an invitation still loading, null one that does not exist. */
export function invitationStep(
    invitation: InvitationView | undefined,
    visitor: Visitor,
    now: number
): InvitationStep {
    if (invitation === undefined) {
        return { step: 'loading' }
    }

    if (invitation === null) {
        return { step: 'missing' }
    }

    if (invitation.status === 'accepted') {
        return { step: 'accepted' }
    }

    if (isInvitationExpired(invitation.expiresAt, now)) {
        return { step: 'expired', invitation }
    }

    if (visitor.status !== 'signed-in') {
        return visitor.status === 'unknown'
            ? { step: 'loading' }
            : { step: 'sign-in', invitation }
    }

    const isInvited =
        visitor.email !== null &&
        normalizeEmail(visitor.email) === invitation.email

    return { step: isInvited ? 'accept' : 'other-account', invitation }
}
