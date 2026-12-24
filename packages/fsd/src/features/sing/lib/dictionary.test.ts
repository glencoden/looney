import { expect, test } from 'vitest'
import { DICTIONARIES, dictionaryFor } from './dictionary'

test.each([
    [['de-DE', 'en'], 'de'],
    [['de-CH'], 'de'],
    [['en-GB', 'de'], 'en'],
    [['fr-FR', 'de-DE', 'en'], 'de'],
    [['fr-FR'], 'en'],
    [[], 'en'],
])('a phone that prefers %j reads %s', (languages, locale) => {
    expect(dictionaryFor(languages).locale).toBe(locale)
})

function shapeOf(value: unknown): unknown {
    if (typeof value !== 'object' || value === null) {
        return typeof value
    }

    return Object.fromEntries(
        Object.entries(value).map(([key, inner]) => [key, shapeOf(inner)])
    )
}

test('both languages say the same things', () => {
    expect(shapeOf(DICTIONARIES.de)).toEqual(shapeOf(DICTIONARIES.en))
})

test('no text is left empty', () => {
    const texts = (value: unknown): string[] =>
        typeof value === 'string'
            ? [value]
            : typeof value === 'object' && value !== null
              ? Object.values(value).flatMap(texts)
              : []

    for (const dictionary of Object.values(DICTIONARIES)) {
        expect(texts(dictionary).filter((text) => text.trim() === '')).toEqual(
            []
        )
    }
})
