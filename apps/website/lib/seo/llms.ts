import { groupByGenre, isUnknownGenre } from '@looney/domain/catalog'
import {
    faqItems,
    fill,
    splitEvents,
    type Locale,
} from '@looney/fsd/widgets/landing-page'
import { CONTENT, LOCALES, PATHS } from '../site'
import type { SiteData } from '../site-data'
import { absoluteUrl } from './metadata'

const LABELS: Record<
    Locale,
    {
        pages: string
        home: string
        full: string
        fullNote: string
        other: string
        upcoming: string
        booking: string
        bookingText: string
    }
> = {
    de: {
        pages: 'Seiten',
        home: 'Startseite',
        full: 'Alles in einer Datei',
        fullNote: 'Termine, die ganze Songliste, Referenzen und Antworten',
        other: 'English version',
        upcoming: 'Kommende Termine',
        booking: 'Buchung',
        bookingText:
            'Anfragen über das Formular auf {url} oder per E-Mail an {email}.',
    },
    en: {
        pages: 'Pages',
        home: 'Home page',
        full: 'Everything in one file',
        fullNote: 'Dates, the whole song list, clients and answers',
        other: 'Deutsche Fassung',
        upcoming: 'Upcoming dates',
        booking: 'Booking',
        bookingText:
            'Enquiries through the form on {url} or by email to {email}.',
    },
}

const llmsPath = (locale: Locale, file: string) =>
    locale === 'de' ? `/${file}` : `/${locale}/${file}`

function head(locale: Locale) {
    const { landing, meta } = CONTENT[locale]

    return [`# ${landing.band.name}: ${landing.hero.title}`, `> ${meta.about}`]
}

function booking(locale: Locale) {
    const { landing } = CONTENT[locale]
    const labels = LABELS[locale]

    return [
        `## ${labels.booking}`,
        fill(labels.bookingText, {
            url: absoluteUrl(`${PATHS.home[locale]}#contact`),
            email: landing.band.email,
        }),
    ]
}

/** The short file: what the site is and where its parts are. */
export function llmsText(locale: Locale): string {
    const { landing, meta } = CONTENT[locale]
    const labels = LABELS[locale]
    const home = absoluteUrl(PATHS.home[locale])
    const other = LOCALES.find((candidate) => candidate !== locale)!
    const section = (id: string, label: string) => `- [${label}](${home}#${id})`

    return [
        ...head(locale),
        `## ${labels.pages}`,
        [
            `- [${labels.home}](${home}): ${meta.description}`,
            section('events', landing.events.heading),
            section('songs', landing.songs.heading),
            section('references', landing.references.heading),
            section('faq', landing.faq.heading),
            section('contact', landing.contact.heading),
            `- [${labels.full}](${absoluteUrl(llmsPath(locale, 'llms-full.txt'))}): ${labels.fullNote}`,
            `- [${labels.other}](${absoluteUrl(llmsPath(other, 'llms.txt'))})`,
        ].join('\n'),
        ...booking(locale),
    ].join('\n\n')
}

/** The long file: everything the page says, as text. */
export function llmsFullText(locale: Locale, data: SiteData): string {
    const { landing } = CONTENT[locale]
    const labels = LABELS[locale]
    const { upcoming } = splitEvents(data.events, data.today)
    const genres = groupByGenre(data.songs)

    return [
        ...head(locale),
        `## ${landing.faq.heading}`,
        ...faqItems(landing, data.songs.length).flatMap(
            ({ question, answer }) => [`### ${question}`, answer]
        ),
        ...(upcoming.length > 0
            ? [
                  `## ${labels.upcoming}`,
                  upcoming
                      .map(
                          ({ date, title, location, publicNote }) =>
                              `- ${date}: ${[title, location, publicNote].filter(Boolean).join(', ')}`
                      )
                      .join('\n'),
              ]
            : []),
        ...(genres.length > 0
            ? [
                  `## ${landing.songs.heading} (${data.songs.length})`,
                  ...genres.flatMap(({ genre, songs }) => [
                      `### ${isUnknownGenre(genre) ? landing.songs.unknownGenre : genre}`,
                      songs
                          .map(({ artist, title }) => `- ${artist}: ${title}`)
                          .join('\n'),
                  ]),
              ]
            : []),
        ...(data.references.length > 0
            ? [
                  `## ${landing.references.heading}`,
                  data.references.map(({ name }) => `- ${name}`).join('\n'),
              ]
            : []),
        ...booking(locale),
    ].join('\n\n')
}

export function textResponse(text: string) {
    return new Response(`${text}\n`, {
        headers: { 'content-type': 'text/plain; charset=utf-8' },
    })
}
