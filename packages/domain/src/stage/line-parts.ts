import type { LyricsLine } from '../catalog'
import type { LyricsPlace } from './lyrics-place'

/**
 * An underscore ties words that move on together, as in a fast rap. The singer
 * reads a space.
 */
const shown = (letters: string): string => letters.replaceAll('_', ' ')

/** A word made of pauses only leaves no gap. */
const joinWords = (words: string[]): string =>
    shown(words.filter((word) => word !== '').join(' '))

export const lineText = (line: LyricsLine): string =>
    joinWords(line.map((syllables) => syllables.join('')))

/** Splits a line behind the syllable that is being sung. */
export function lineParts(
    line: LyricsLine,
    { word, syllable }: LyricsPlace
): { sung: string; rest: string } {
    const before = line.slice(0, word).map((syllables) => syllables.join(''))
    const current = line[word]?.slice(0, syllable + 1).join('') ?? ''
    const sung = joinWords([...before, current])

    return { sung, rest: lineText(line).slice(sung.length) }
}
