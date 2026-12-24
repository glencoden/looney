import type { Locale } from '@looney/fsd/widgets/landing-page'
import type { Metadata } from 'next'
import { CONTENT, DEFAULT_LOCALE, LOCALES, PATHS, type PageName } from '../site'
import { WEBSITE_URL } from '../website-url'

const OPEN_GRAPH_LOCALES: Record<Locale, string> = { de: 'de_DE', en: 'en_GB' }

export const OG_IMAGE_SIZE = { width: 1200, height: 630 }

export const ogImagePath = (locale: Locale) => `/og/${locale}`

export const absoluteUrl = (path: string) =>
    new URL(path, WEBSITE_URL).toString()

/**
 * The head of a page that exists in every language: title, description, its
 * one canonical address, the same page in the other languages, and how it
 * looks when shared. Every such page takes its metadata from here.
 */
export function pageMetadata({
    page,
    locale,
    title,
    description,
    isIndexed = true,
}: {
    page: PageName
    locale: Locale
    title: string
    description: string
    isIndexed?: boolean
}): Metadata {
    const { meta, landing } = CONTENT[locale]
    const url = absoluteUrl(PATHS[page][locale])
    const image = {
        url: absoluteUrl(ogImagePath(locale)),
        ...OG_IMAGE_SIZE,
        alt: meta.ogAlt,
        type: 'image/png',
    }

    return {
        metadataBase: new URL(WEBSITE_URL),
        title: { absolute: title },
        description,
        applicationName: landing.band.name,
        alternates: {
            canonical: url,
            languages: {
                ...Object.fromEntries(
                    LOCALES.map((other) => [
                        other,
                        absoluteUrl(PATHS[page][other]),
                    ])
                ),
                'x-default': absoluteUrl(PATHS[page][DEFAULT_LOCALE]),
            },
        },
        robots: isIndexed
            ? {
                  index: true,
                  follow: true,
                  'max-image-preview': 'large',
                  'max-snippet': -1,
                  'max-video-preview': -1,
              }
            : { index: false, follow: true },
        openGraph: {
            type: 'website',
            url,
            siteName: landing.band.name,
            title,
            description,
            locale: OPEN_GRAPH_LOCALES[locale],
            alternateLocale: LOCALES.filter((other) => other !== locale).map(
                (other) => OPEN_GRAPH_LOCALES[other]
            ),
            images: [image],
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
            images: [image],
        },
        formatDetection: { telephone: false, address: false, email: false },
    }
}
