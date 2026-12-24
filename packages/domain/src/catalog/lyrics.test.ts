import { describe, expect, test } from 'vitest'
import {
    applySplits,
    areSplitsOf,
    countSteps,
    hasBreakBefore,
    normalizeLyrics,
    parseLyrics,
    plainLyrics,
    replaceWord,
    stripBreaks,
    toggleBreak,
    unsplitWords,
} from './lyrics'

/** Writes a break as `|` and a pause as `%`, which reads better. */
const b = (text: string) =>
    text.replaceAll('|', '\u2027').replaceAll('%', '\u25cb')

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

test('every pause is a step of its own, wherever it stands', () => {
    const lyrics = b('%Yay|a%ee% %\n\n%%\nyou')

    expect(parseLyrics(lyrics)).toEqual([
        [['', 'Yay', 'a', '', 'ee', ''], ['']],
        [['', '']],
        [['you']],
    ])
    expect(countSteps(lyrics)).toBe(10)
})

test('neither a doubled break nor white space is a pause', () => {
    expect(parseLyrics(b(' Yay||a  ee \n'))).toEqual([[['Yay', 'a'], ['ee']]])
})

test('reads without breaks and pauses', () => {
    expect(plainLyrics(b('%Sing|ing % a%long %\n%\n  you'))).toBe(
        'Singing along\n\n  you'
    )
})

test('drops a break at the edge of a word, and carriage returns', () => {
    expect(normalizeLyrics(b('|sing|ing|\r\n| you'))).toBe(b('sing|ing\n you'))
    expect(normalizeLyrics(b('%|sing|%|ing'))).toBe(b('%sing%ing'))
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

test('leaves words with a pause alone', () => {
    const lyrics = b('sing%ing % singing% singing')

    expect(unsplitWords(lyrics)).toEqual(['singing'])
    expect(applySplits(lyrics, [b('sing|ing')])).toBe(
        b('sing%ing % singing% sing|ing')
    )
})

test('accepts only splits that leave the word and the pauses as they were', () => {
    const lyrics = b('singing % along a%way')

    expect(areSplitsOf(lyrics, [b('sing|ing')])).toBe(true)
    expect(areSplitsOf(lyrics, [b('Sing|ing')])).toBe(false)
    expect(areSplitsOf(lyrics, [b('sin|gin')])).toBe(false)
    expect(areSplitsOf(lyrics, [b('sing||ing')])).toBe(false)
    expect(areSplitsOf(lyrics, [b('|along')])).toBe(false)
    expect(areSplitsOf(lyrics, [b('a%long')])).toBe(false)
    expect(areSplitsOf(lyrics, [b('along%')])).toBe(false)
    expect(areSplitsOf(lyrics, ['away'])).toBe(false)
})
