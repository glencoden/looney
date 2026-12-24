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
    EMAIL_INVALID: 'This is not an email address.',
    NAME_TAKEN: 'This name is already in use.',
    LAST_ADMIN:
        'The organization needs an admin. Make someone else admin first.',
    ALREADY_MEMBER: 'This person is already a member.',
    ALREADY_INVITED: 'This address is already invited.',
    INVITATION_EXPIRED: 'This invitation has expired.',
    INVITATION_WRONG_ADDRESS: 'This invitation is for another address.',
    SYLLABLE_CHECK_FAILED: 'No syllables were found this time. Try again.',
    DATE_INVALID: 'This is not a date.',
    WEB_ADDRESS_INVALID: 'This is not a web address.',
    NOT_A_MEMBER: 'This person is not a member.',
    SECRET_INVALID: 'This is not an old join link.',
    SECRET_TAKEN: 'This link belongs to another organization.',
    SESSION_NOT_STARTED: 'This session has not started yet.',
    SESSION_STARTED: 'This session has already started.',
    SESSION_ENDED: 'This session has ended.',
    SESSION_FULL: 'This session takes no more sign-ups.',
    QUEUE_CHANGED: 'The queue has just changed. Look again.',
    LIP_LIMIT_REACHED: 'There are already three songs in the queue.',
    SONG_ALREADY_CHOSEN: 'This song is already in the queue.',
    STAGE_KEY_UNKNOWN: 'This is not a valid stage key.',
    LOGO_TOO_LARGE: 'This file is too large. A logo can have 500 kB.',
    LOGO_NOT_AN_IMAGE: 'A logo is a PNG, JPEG, WebP or SVG file.',
    LOGO_UNSAFE:
        'This SVG contains scripts or links. Export it as a plain SVG or a PNG.',
    SENT_TOO_FAST: 'That was fast. Send it once more.',
}

export function refusalMessage(error: unknown): string {
    const code = error instanceof ConvexError ? refusalCodeOf(error.data) : null

    return code ? REFUSAL_COPY[code] : GENERIC
}
