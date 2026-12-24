import { refusalCodeOf, type RefusalCode } from '@looney/domain/refusal'
import { ConvexError } from 'convex/values'

const GENERIC = 'That did not work. Try again.'

const REFUSAL_COPY: Record<RefusalCode, string> = {
    NOT_SIGNED_IN: 'You are signed out. Sign in again.',
    NOT_FOUND: 'This no longer exists.',
    ADMIN_ONLY: 'Only an admin can do that.',
    RATE_LIMITED: 'Too many attempts. Try again in a moment.',
    TEXT_REQUIRED: 'This cannot be empty.',
    TEXT_TOO_LONG: 'This is too long.',
}

export function refusalMessage(error: unknown): string {
    const code = error instanceof ConvexError ? refusalCodeOf(error.data) : null

    return code ? REFUSAL_COPY[code] : GENERIC
}
