import { parseLyrics } from '@looney/domain/catalog'
import { expect, test } from 'vitest'
import { lineParts } from './line-parts'

const [line] = parseLyrics('Hel‧lo my  dar‧‧ling')

test.each([
    [0, 0, 'Hel', 'lo my darling'],
    [0, 1, 'Hello', ' my darling'],
    [1, 0, 'Hello my', ' darling'],
    [2, 0, 'Hello my dar', 'ling'],
    // A held note lights nothing new.
    [2, 1, 'Hello my dar', 'ling'],
    [2, 2, 'Hello my darling', ''],
])('word %i, syllable %i', (word, syllable, sung, rest) => {
    expect(lineParts(line!, { line: 0, word, syllable })).toEqual({
        sung,
        rest,
    })
})

test('shows words tied by underscores with spaces', () => {
    const [tied] = parseLyrics('Ich_wet‧te, heu‧te')

    expect(lineParts(tied!, { line: 0, word: 0, syllable: 0 })).toEqual({
        sung: 'Ich wet',
        rest: 'te, heute',
    })
})
