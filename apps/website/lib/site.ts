import type { Locale } from '@looney/fsd/widgets/landing-page'
import { de } from '@/content/de'
import { en } from '@/content/en'
import type { SiteContent } from '@/content/site-content'

/**
 * The organization whose events, songs and references this website shows. Only
 * the end-to-end suite names another.
 */
export const ORGANIZATION_SLUG =
    process.env.WEBSITE_ORGANIZATION_SLUG ?? 'looneytunez'

export const LOCALES = ['de', 'en'] as const satisfies readonly Locale[]

/** The language a visitor gets whose own is neither. */
export const DEFAULT_LOCALE: Locale = 'de'

export const CONTENT: Record<Locale, SiteContent> = { de, en }

export const isLocale = (value: string): value is Locale =>
    LOCALES.some((locale) => locale === value)

/** The address of every page, per language. */
export const PATHS = {
    home: { de: '/', en: '/en' },
    imprint: { de: '/impressum', en: '/en/imprint' },
    privacy: { de: '/datenschutz', en: '/en/privacy' },
} as const satisfies Record<string, Record<Locale, string>>

export type PageName = keyof typeof PATHS

/**
 * Whether the imprint and the privacy notice still hold placeholders. While
 * they do, search engines are told to leave them out.
 */
export const IS_LEGAL_TEXT_PENDING = true

export const CONTACT_ACTION = '/api/contact'

export const TEASER = {
    poster: '/teaser-poster.webp',
    silent: [
        { src: '/teaser.webm', type: 'video/webm; codecs="av01.0.04M.08"' },
        { src: '/teaser.mp4', type: 'video/mp4' },
    ],
    withSound: '/teaser-sound.mp4',
}
