import { expect, test } from 'vitest'
import type { SiteData } from '../site-data'
import { homeJsonLd, serializeJsonLd, subpageJsonLd } from './json-ld'
import { llmsFullText, llmsText } from './llms'
import { pageMetadata } from './metadata'

const DATA: SiteData = {
    today: '2026-12-24',
    events: [
        {
            title: 'Christmas karaoke',
            date: '2026-12-12',
            location: 'Monster Ronson’s, Berlin',
            locationUrl: '',
            publicNote: '',
        },
        {
            title: 'Rock karaoke',
            date: '2027-03-20',
            location: 'Knust, Hamburg',
            locationUrl: 'https://knust.example',
            publicNote: 'Free entry.',
        },
    ],
    songs: [
        { artist: 'Blur', title: 'Song 2', genre: 'Rock' },
        { artist: 'Adele', title: 'Hello', genre: 'Pop' },
        { artist: 'Nobody', title: 'Unsorted', genre: 'Unknown' },
    ],
    references: [
        {
            name: 'Vice',
            url: '',
            logoUrl: 'https://files.example/1',
            isVector: false,
        },
    ],
}

type Node = Record<string, unknown>

const nodesOf = (jsonLd: { '@graph': Node[] }) => jsonLd['@graph']
const typed = (nodes: Node[], type: string) =>
    nodes.filter((node) => node['@type'] === type)

/** Every `{ "@id": … }` that only points somewhere. */
function references(value: unknown): string[] {
    if (Array.isArray(value)) {
        return value.flatMap(references)
    }

    if (typeof value !== 'object' || value === null) {
        return []
    }

    const entries = Object.entries(value)

    return entries.length === 1 && entries[0]![0] === '@id'
        ? [String(entries[0]![1])]
        : entries.flatMap(([, inner]) => references(inner))
}

test('the home page describes band, site, page, questions and the events to come', () => {
    const nodes = nodesOf(homeJsonLd('de', DATA))

    expect(nodes.map((node) => node['@type'])).toEqual([
        'MusicGroup',
        'WebSite',
        'WebPage',
        'FAQPage',
        'MusicEvent',
    ])
    expect(typed(nodes, 'MusicEvent')).toMatchObject([
        {
            name: 'Rock karaoke',
            startDate: '2027-03-20',
            description: 'Free entry.',
            location: {
                '@type': 'Place',
                name: 'Knust, Hamburg',
                url: 'https://knust.example',
            },
            performer: { '@id': 'https://band.example/#band' },
        },
    ])
    expect(typed(nodes, 'WebPage')[0]).toMatchObject({
        '@id': 'https://band.example/#webpage',
        inLanguage: 'de',
    })
    expect(typed(nodesOf(homeJsonLd('en', DATA)), 'WebPage')[0]).toMatchObject({
        '@id': 'https://band.example/en#webpage',
        isPartOf: { '@id': 'https://band.example/#website' },
    })
})

test('every reference by id leads to a node of the same graph', () => {
    for (const jsonLd of [
        homeJsonLd('de', DATA),
        homeJsonLd('en', DATA),
        subpageJsonLd('privacy', 'en', { title: 'Privacy', description: '' }),
    ]) {
        const ids = nodesOf(jsonLd).map((node) => node['@id'])

        expect(new Set(ids).size).toBe(ids.length)

        for (const reference of references(jsonLd)) {
            expect(ids).toContain(reference)
        }
    }
})

test('an answer states the number of songs the page lists', () => {
    const [faq] = typed(nodesOf(homeJsonLd('de', DATA)), 'FAQPage')
    const text = JSON.stringify(faq)

    expect(text).toContain('Aktuell 3:')
    expect(text).not.toContain('{songCount}')
})

test('without songs no answer counts them', () => {
    const [faq] = typed(
        nodesOf(homeJsonLd('de', { ...DATA, songs: [] })),
        'FAQPage'
    )
    const questions = faq!.mainEntity as unknown[]

    expect(questions).toHaveLength(5)
    expect(JSON.stringify(faq)).not.toMatch(/Aktuell|songCount/)
})

test('no profile is claimed while none is known', () => {
    const [band] = typed(nodesOf(homeJsonLd('de', DATA)), 'MusicGroup')

    expect(band).not.toHaveProperty('sameAs')
})

test('a subpage names the way to it', () => {
    const nodes = nodesOf(
        subpageJsonLd('imprint', 'de', { title: 'Impressum', description: '' })
    )

    expect(typed(nodes, 'BreadcrumbList')[0]).toMatchObject({
        itemListElement: [
            { position: 1, item: 'https://band.example/' },
            { position: 2, item: 'https://band.example/impressum' },
        ],
    })
})

test('nothing in the data can end the script element', () => {
    const serialized = serializeJsonLd({
        name: '</script><script>alert(1)</script> & \u2028',
    })

    expect(serialized).not.toMatch(/[<>&\u2028]/)
    expect(JSON.parse(serialized)).toEqual({
        name: '</script><script>alert(1)</script> & \u2028',
    })
})

test('a page names its one address and itself in every language', () => {
    const metadata = pageMetadata({
        page: 'privacy',
        locale: 'en',
        title: 'Privacy',
        description: 'About data.',
        isIndexed: false,
    })

    expect(metadata.alternates).toEqual({
        canonical: 'https://band.example/en/privacy',
        languages: {
            de: 'https://band.example/datenschutz',
            en: 'https://band.example/en/privacy',
            'x-default': 'https://band.example/datenschutz',
        },
    })
    expect(metadata.robots).toEqual({ index: false, follow: true })
    expect(metadata.openGraph).toMatchObject({
        url: 'https://band.example/en/privacy',
        locale: 'en_GB',
        alternateLocale: ['de_DE'],
        images: [
            { url: 'https://band.example/og/en', width: 1200, height: 630 },
        ],
    })
    expect(
        pageMetadata({ page: 'home', locale: 'de', title: '', description: '' })
            .robots
    ).toMatchObject({ index: true, follow: true })
})

test('the text files say what the page says', () => {
    const short = llmsText('de')
    const full = llmsFullText('en', DATA)

    expect(short).toMatch(/^# Looneytunez: Live Rock Karaoke\n\n> /)
    expect(short).toContain('(https://band.example/#songs)')
    expect(short).toContain('(https://band.example/llms-full.txt)')
    expect(short).toContain('(https://band.example/en/llms.txt)')

    expect(full).toContain('### What is live karaoke?')
    expect(full).toContain('3 right now')
    expect(full).toContain(
        '- 2027-03-20: Rock karaoke, Knust, Hamburg, Free entry.'
    )
    expect(full).not.toContain('Christmas karaoke')
    expect(full).toContain('## Songs (3)\n\n### Pop\n\n- Adele: Hello')
    expect(full).toContain('### And also\n\n- Nobody: Unsorted')
    expect(full).toContain('## Clients\n\n- Vice')
    expect(full).toContain('https://band.example/en#contact')
})
