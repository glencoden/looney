import { isCalendarDay } from '@looney/domain/calendar-day'
import { EMAIL_ADDRESS, isEmailAddress } from '@looney/domain/identity'
import { refusalCodeOf } from '@looney/domain/refusal'
import {
    CONTACT_EVENT_PLACE,
    CONTACT_MESSAGE,
    CONTACT_NAME,
} from '@looney/domain/site'
import type { TextBound } from '@looney/domain/text-bound'
import type { ContactFormCopy } from './content'

export const CONTACT_FIELDS = [
    'name',
    'email',
    'eventDate',
    'eventPlace',
    'message',
] as const

export type ContactField = (typeof CONTACT_FIELDS)[number]
export type ContactValues = Record<ContactField, string>
export type ContactError = keyof ContactFormCopy['errors']
export type ContactErrors = Partial<Record<ContactField | 'form', ContactError>>

export const CONTACT_BOUNDS: Partial<Record<ContactField, TextBound>> = {
    name: CONTACT_NAME,
    email: EMAIL_ADDRESS,
    eventPlace: CONTACT_EVENT_PLACE,
    message: CONTACT_MESSAGE,
}

function fieldError(field: ContactField, value: string): ContactError | null {
    const text = value.trim()
    const bound = CONTACT_BOUNDS[field]

    if (bound?.required && text === '') {
        return 'required'
    }

    if (bound && text.length > bound.maxLength) {
        return 'tooLong'
    }

    if (field === 'email' && !isEmailAddress(text.toLowerCase())) {
        return 'email'
    }

    if (field === 'eventDate' && text !== '' && !isCalendarDay(text)) {
        return 'date'
    }

    return null
}

/** What the form can tell before sending. The server judges again. */
export function contactErrors(values: ContactValues): ContactErrors {
    const errors: ContactErrors = {}

    for (const field of CONTACT_FIELDS) {
        const error = fieldError(field, values[field])

        if (error) {
            errors[field] = error
        }
    }

    return errors
}

const isContactField = (name: string): name is ContactField =>
    CONTACT_FIELDS.some((field) => field === name)

/**
 * Where a refusal of the server belongs: at the field its detail names, or at
 * the form. Anything else is a failure to send.
 */
export function refusalErrors(refusal: unknown): ContactErrors {
    const code = refusalCodeOf(refusal)
    const detail =
        typeof refusal === 'object' && refusal !== null && 'detail' in refusal
            ? String(refusal.detail).split(':')[0]!
            : ''
    const field = isContactField(detail) ? detail : 'form'

    switch (code) {
        case 'TEXT_REQUIRED':
            return { [field]: 'required' }
        case 'TEXT_TOO_LONG':
            return { [field]: 'tooLong' }
        case 'EMAIL_INVALID':
            return { email: 'email' }
        case 'DATE_INVALID':
            return { eventDate: 'date' }
        case 'SENT_TOO_FAST':
            return { form: 'tooFast' }
        case 'RATE_LIMITED':
            return { form: 'rateLimited' }
        default:
            return { form: 'failed' }
    }
}
