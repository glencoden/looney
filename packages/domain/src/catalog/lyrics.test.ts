import { describe, expect, test } from 'vitest'
import {
    applySplits,
    areSplitsOf,
    hasBreakBefore,
    lyricsFromHyphenated,
    normalizeLyrics,
    parseLyrics,
    replaceWord,
    stripBreaks,
    toggleBreak,
    unsplitWords,
} from './lyrics'

/** Writes a break as `|`, which reads better. */
const b = (text: string) => text.replaceAll('|', '\u2027')

test('parses lines, words and syllables', () => {
    expect(parseLyrics(b('Sing|ing  a|long\r\n\r\n ex-girl|friend\n'))).toEqual(
        [
            [
                ['Sing', 'ing'],
                ['a', 'long'],
            ],
            [['ex-girl', 'friend']],
        ]
    )
    expect(parseLyrics('')).toEqual([])
})

test('two breaks in a row hold a note', () => {
    expect(parseLyrics(b('Yay|a||ee'))).toEqual([[['Yay', 'a', '', 'ee']]])
})

test('drops a break at the edge of a word, and carriage returns', () => {
    expect(normalizeLyrics(b('|sing|ing|\r\n| you'))).toBe(b('sing|ing\n you'))
})

describe('toggling a break', () => {
    test('sets and removes it', () => {
        expect(toggleBreak('singing', 4)).toBe(b('sing|ing'))
        expect(toggleBreak(b('sing|ing'), 4)).toBe('singing')
        expect(toggleBreak(b('e|le|ven'), 3)).toBe(b('e|leven'))
        expect(toggleBreak(b('a||ee'), 1)).toBe('aee')
    })

    test('does nothing in front of the word or beyond it', () => {
        expect(toggleBreak('sing', 0)).toBe('sing')
        expect(toggleBreak('sing', 4)).toBe('sing')
    })

    test('tells where one stands', () => {
        expect(hasBreakBefore(b('sing|ing'), 4)).toBe(true)
        expect(hasBreakBefore(b('sing|ing'), 3)).toBe(false)
    })
})

test('replaces whole words only', () => {
    expect(replaceWord('any many any,\nany', 'any', b('a|ny'))).toBe(
        b('a|ny many any,\na|ny')
    )
})

test('finds the words nobody has split', () => {
    expect(
        unsplitWords(
            b("Hel|lo, singing! it I'm singing_along (ex-lover) Süden")
        )
    ).toEqual(['singing', "I'm", 'along', 'lover', 'Süden'])
})

test('applies splits and touches nothing else', () => {
    const lyrics = b('Singing, singing  a|long\n\n(ex-lover) lovers')
    const split = applySplits(lyrics, [b('sing|ing'), b('lov|er')])

    expect(split).toBe(b('Singing, sing|ing  a|long\n\n(ex-lov|er) lovers'))
    expect(stripBreaks(split)).toBe(stripBreaks(lyrics))
})

test('accepts only splits that leave the word as it was', () => {
    const words = ['singing', 'along']

    expect(areSplitsOf(words, [b('sing|ing')])).toBe(true)
    expect(areSplitsOf(words, [b('Sing|ing')])).toBe(false)
    expect(areSplitsOf(words, [b('sin|gin')])).toBe(false)
    expect(areSplitsOf(words, [b('sing||ing')])).toBe(false)
    expect(areSplitsOf(words, [b('|along')])).toBe(false)
})

test.each([
    ['gam-ble, e-le-ven', 'gam|ble, e|le|ven'],
    ['III--EEEE--IIII', 'III||EEEE||IIII'],
    ['INTRO - RIFF', 'INTRO - RIFF'],
    ['Ag-ain and -again you-', 'Ag|ain and -again you-'],
    ['*-*-*\r\n1-2-', '*|*|*\n1|2-'],
])('converts old lyrics: %s', (old, converted) => {
    expect(lyricsFromHyphenated(old)).toBe(b(converted))
})
