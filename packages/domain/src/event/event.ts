import type { TextBound } from '../text-bound'

export const EVENT_TEXT_BOUNDS = {
    title: { field: 'eventTitle', maxLength: 120, required: true },
    location: { field: 'eventLocation', maxLength: 200, required: false },
    contactPerson: {
        field: 'eventContactPerson',
        maxLength: 300,
        required: false,
    },
    fee: { field: 'eventFee', maxLength: 120, required: false },
    description: {
        field: 'eventDescription',
        maxLength: 4000,
        required: false,
    },
    publicNote: { field: 'eventPublicNote', maxLength: 300, required: false },
} as const satisfies Record<string, TextBound>

export type EventTextField = keyof typeof EVENT_TEXT_BOUNDS

export const EVENT_WEB_ADDRESS_BOUNDS = {
    locationUrl: { field: 'eventLocationUrl', maxLength: 500, required: false },
    link: { field: 'eventLink', maxLength: 500, required: false },
} as const satisfies Record<string, TextBound>

export type EventWebAddressField = keyof typeof EVENT_WEB_ADDRESS_BOUNDS

/** How long the website goes on listing a public event after its day. */
export const PUBLIC_EVENT_DAYS = 180
