import type { ReactNode } from 'react'

export type Locale = 'de' | 'en'

export const SECTION_IDS = ['events', 'songs', 'references', 'contact'] as const

export type SectionId = (typeof SECTION_IDS)[number]

export type Link = { label: string; href: string }

export type ContactFormCopy = {
    name: string
    email: string
    eventDate: string
    eventPlace: string
    message: string
    optional: string
    /** A label no person reads: the field is there for machines to fill in. */
    honeypot: string
    submit: string
    errors: {
        required: string
        email: string
        date: string
        tooLong: string
        tooFast: string
        rateLimited: string
        failed: string
    }
    success: {
        /** `{name}` is replaced by what the sender typed. */
        title: string
        text: string
        again: string
    }
}

/** Every word the landing page shows, in one language. */
export type LandingCopy = {
    locale: Locale
    band: { name: string; email: string }
    navigation: Record<SectionId, string> & {
        label: string
        skip: string
        top: string
    }
    otherLanguage: Link & { locale: Locale }
    hero: {
        title: string
        tagline: string
        cta: string
        tape: string[]
        video: {
            label: string
            play: string
            pause: string
            soundOn: string
            soundOff: string
        }
    }
    events: {
        heading: string
        empty: string
        emptyAction: string
        past: string
        /** Stands where an event has no public note. */
        defaultNote: string
    }
    songs: {
        heading: string
        /** `{count}` is replaced by the number of songs. */
        count: string
        unknownGenre: string
        empty: string
    }
    references: { heading: string; empty: string }
    faq: {
        heading: string
        /** `{songCount}` in an answer is replaced by the number of songs. */
        items: { question: string; answer: string }[]
    }
    contact: {
        heading: string
        direct: string
        /** What the band is booked for. */
        occasions: string[]
        form: ContactFormCopy
    }
    footer: { imprint: Link; privacy: Link; rights: string }
}

export type PublicEvent = {
    title: string
    date: string
    location: string
    locationUrl: string
    publicNote: string
}

export type PublicSong = { artist: string; title: string; genre: string }

export type PublicReference = { name: string; url: string; logo: ReactNode }

/** What the organization has put on its website. */
export type LandingData = {
    /** The day it is where the band is at home. */
    today: string
    events: PublicEvent[]
    songs: PublicSong[]
    references: PublicReference[]
}

export const fill = (text: string, values: Record<string, string | number>) =>
    text.replace(/\{(\w+)\}/g, (token, key: string) =>
        key in values ? String(values[key]) : token
    )
