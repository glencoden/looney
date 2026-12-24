import { expect, test } from 'vitest'
import { hasLinks, linkParts } from './link-parts'

const linksIn = (text: string) =>
    linkParts(text).flatMap(({ text, href }) => (href ? [[text, href]] : []))

test('keeps all of the text', () => {
    const text = 'Ada, 0171 1234567 (ada@halle.de).\nSee https://halle.de/a.'

    expect(
        linkParts(text)
            .map((part) => part.text)
            .join('')
    ).toBe(text)
    expect(linksIn(text)).toEqual([
        ['0171 1234567', 'tel:01711234567'],
        ['ada@halle.de', 'mailto:ada@halle.de'],
        ['https://halle.de/a', 'https://halle.de/a'],
    ])
})

test.each([
    ['+49 (0)171 / 123-45 67', 'tel:+491711234567'],
    ['+49 171 1234567', 'tel:+491711234567'],
    ['(030) 1234567', 'tel:0301234567'],
    ['www.halle.de', 'https://www.halle.de'],
])('links %s', (text, href) => {
    expect(linksIn(text).map(([, found]) => found)).toEqual([href])
})

test.each([
    '01.02.2027',
    '2027-01-02',
    '09:00-17:00',
    '10115 Berlin',
    '800 plus travel',
    'javascript:alert(1)',
])('finds nothing in %s', (text) => {
    expect(hasLinks(text)).toBe(false)
})
