import type { TextBound } from '../text-bound'

export const CONTACT_NAME: TextBound = {
    field: 'name',
    maxLength: 120,
    required: true,
}

export const CONTACT_MESSAGE: TextBound = {
    field: 'message',
    maxLength: 4000,
    required: true,
}

export const CONTACT_EVENT_PLACE: TextBound = {
    field: 'eventPlace',
    maxLength: 200,
    required: false,
}

/** A person needs longer than this to fill in the form. */
export const CONTACT_MIN_FILL_MS = 3000

export const CONTACT_DELIVERY_STATUSES = ['pending', 'sent', 'failed'] as const

export type ContactDeliveryStatus = (typeof CONTACT_DELIVERY_STATUSES)[number]

export type ContactMessageContent = {
    name: string
    email: string
    message: string
    eventDate?: string
    eventPlace?: string
}

const germanDay = (day: string) => day.split('-').reverse().join('.')

/** The mail that carries a contact message to the band, which reads German. */
export function contactMail(content: ContactMessageContent): {
    subject: string
    text: string
} {
    const { name, email, message, eventDate, eventPlace } = content
    const occasion = [
        eventDate && `Datum: ${germanDay(eventDate)}`,
        eventPlace && `Ort: ${eventPlace}`,
    ].filter(Boolean)

    return {
        subject: `Anfrage von ${name}`,
        text: [
            `${name} (${email}) hat über die Website geschrieben.`,
            occasion.join('\n'),
            message,
            `Eine Antwort auf diese Mail geht an ${email}.`,
        ]
            .filter(Boolean)
            .join('\n\n'),
    }
}
