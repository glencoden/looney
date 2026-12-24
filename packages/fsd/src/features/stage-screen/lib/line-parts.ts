import type { LyricsLine } from '@looney/domain/catalog'
import type { LyricsPlace } from '@looney/domain/stage'

/**
 * An underscore ties words that move on together, as in a fast rap. The singer
 * reads a space.
 */
const shown = (letters: string): string => letters.replaceAll('_', ' ')

export const lineText = (line: LyricsLine): string =>
    shown(line.map((syllables) => syllables.join('')).join(' '))

/** Splits a line behind the syllable that is being sung. */
export function lineParts(
    line: LyricsLine,
    { word, syllable }: LyricsPlace
): { sung: string; rest: string } {
    const text = lineText(line)
    const before = line.slice(0, word).map((syllables) => syllables.join(''))
    const current = line[word]?.slice(0, syllable + 1).join('') ?? ''
    const sung = shown([...before, current].join(' '))

    return { sung, rest: text.slice(sung.length) }
}
