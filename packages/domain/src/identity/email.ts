import type { TextBound } from '../text-bound'

export const EMAIL_ADDRESS: TextBound = {
    field: 'email',
    maxLength: 254,
    required: true,
}

const EMAIL_SHAPE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/

export function normalizeEmail(email: string): string {
    return email.trim().toLowerCase()
}

/** Judges the shape only: whether an address exists, a delivery shows. */
export function isEmailAddress(email: string): boolean {
    return EMAIL_SHAPE.test(email) && email.length <= EMAIL_ADDRESS.maxLength
}
