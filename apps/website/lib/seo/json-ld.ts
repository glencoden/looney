import {
    faqItems,
    splitEvents,
    type Locale,
} from '@looney/fsd/widgets/landing-page'
import { CONTENT, LOCALES, PATHS, type PageName } from '../site'
import type { SiteData } from '../site-data'
import { absoluteUrl, ogImagePath } from './metadata'

type Thing = Record<string, unknown>

/** The band and the website are the same thing on every page, in every language. */
const BAND_ID = absoluteUrl('/#band')
const WEBSITE_ID = absoluteUrl('/#website')

const pageUrl = (page: PageName, locale: Locale) =>
    absoluteUrl(PATHS[page][locale])

function band(locale: Locale): Thing {
    const { landing, meta, sameAs } = CONTENT[locale]

    return {
        '@type': 'MusicGroup',
        '@id': BAND_ID,
        name: landing.band.name,
        alternateName: 'Looney',
        description: meta.about,
        url: absoluteUrl('/'),
        email: landing.band.email,
        genre: meta.genres,
        logo: absoluteUrl('/logo-480.webp'),
        image: absoluteUrl(ogImagePath(locale)),
        foundingLocation: { '@type': 'City', name: 'Berlin' },
        areaServed: { '@type': 'Country', name: 'Germany' },
        ...(sameAs.length > 0 && { sameAs }),
    }
}

function website(locale: Locale): Thing {
    return {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        url: absoluteUrl('/'),
        name: CONTENT[locale].landing.band.name,
        inLanguage: LOCALES,
        publisher: { '@id': BAND_ID },
    }
}

function webPage(
    page: PageName,
    locale: Locale,
    { title, description }: { title: string; description: string }
): Thing {
    const url = pageUrl(page, locale)

    return {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: title,
        description,
        inLanguage: locale,
        isPartOf: { '@id': WEBSITE_ID },
        about: { '@id': BAND_ID },
    }
}

const graph = (things: Thing[]) => ({
    '@context': 'https://schema.org',
    '@graph': things,
})

/** The home page: the band, the site, the page, its questions and the events to come. */
export function homeJsonLd(locale: Locale, data: SiteData) {
    const { landing, meta } = CONTENT[locale]
    const url = pageUrl('home', locale)
    const { upcoming } = splitEvents(data.events, data.today)

    return graph([
        band(locale),
        website(locale),
        {
            ...webPage('home', locale, meta),
            primaryImageOfPage: absoluteUrl(ogImagePath(locale)),
            mainEntity: { '@id': BAND_ID },
        },
        {
            '@type': 'FAQPage',
            '@id': `${url}#faq`,
            url: `${url}#faq`,
            inLanguage: locale,
            isPartOf: { '@id': `${url}#webpage` },
            mainEntity: faqItems(landing, data.songs.length).map(
                ({ question, answer }) => ({
                    '@type': 'Question',
                    name: question,
                    acceptedAnswer: { '@type': 'Answer', text: answer },
                })
            ),
        },
        ...upcoming.map((event, index) => ({
            '@type': 'MusicEvent',
            '@id': `${url}#event-${index + 1}`,
            name: event.title,
            description: event.publicNote || landing.events.defaultNote,
            startDate: event.date,
            eventStatus: 'https://schema.org/EventScheduled',
            eventAttendanceMode:
                'https://schema.org/OfflineEventAttendanceMode',
            url: `${url}#events`,
            image: absoluteUrl(ogImagePath(locale)),
            inLanguage: locale,
            location: {
                '@type': 'Place',
                name: event.location,
                address: event.location,
                ...(event.locationUrl && { url: event.locationUrl }),
            },
            performer: { '@id': BAND_ID },
            organizer: { '@id': BAND_ID },
        })),
    ])
}

/** A page below the home page, and the way to it. */
export function subpageJsonLd(
    page: PageName,
    locale: Locale,
    described: { title: string; description: string }
) {
    const url = pageUrl(page, locale)

    return graph([
        band(locale),
        website(locale),
        {
            ...webPage(page, locale, described),
            breadcrumb: { '@id': `${url}#breadcrumb` },
        },
        {
            '@type': 'BreadcrumbList',
            '@id': `${url}#breadcrumb`,
            itemListElement: [
                {
                    '@type': 'ListItem',
                    position: 1,
                    name: CONTENT[locale].landing.band.name,
                    item: pageUrl('home', locale),
                },
                {
                    '@type': 'ListItem',
                    position: 2,
                    name: described.title,
                    item: url,
                },
            ],
        },
    ])
}

/**
 * JSON for a script element. Inside one, `<` could end the element and the two
 * separators could end a line of script, whatever a text of the band contains.
 */
export function serializeJsonLd(data: unknown): string {
    return JSON.stringify(data)
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e')
        .replace(/&/g, '\\u0026')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029')
}
