import type { LyricsLine } from '../catalog'

/** Names a syllable of a song's lyrics. */
export type LyricsPlace = { line: number; word: number; syllable: number }

/** The first syllable is lit before the first note, which lights the second. */
export const LYRICS_START: LyricsPlace = { line: 0, word: 0, syllable: 0 }

export type StepDirection = 'next' | 'previous'

/** Null at either end of the lyrics. */
export function stepLyrics(
    lines: readonly LyricsLine[],
    place: LyricsPlace,
    direction: StepDirection
): LyricsPlace | null {
    return direction === 'next'
        ? nextPlace(lines, place)
        : previousPlace(lines, place)
}

function nextPlace(
    lines: readonly LyricsLine[],
    { line, word, syllable }: LyricsPlace
): LyricsPlace | null {
    const words = lines[line]

    if (words?.[word] && syllable + 1 < words[word].length) {
        return { line, word, syllable: syllable + 1 }
    }

    if (words && word + 1 < words.length) {
        return { line, word: word + 1, syllable: 0 }
    }

    return line + 1 < lines.length
        ? { line: line + 1, word: 0, syllable: 0 }
        : null
}

function previousPlace(
    lines: readonly LyricsLine[],
    { line, word, syllable }: LyricsPlace
): LyricsPlace | null {
    if (syllable > 0) {
        return { line, word, syllable: syllable - 1 }
    }

    const previousWord = lines[line]?.[word - 1]

    if (previousWord) {
        return { line, word: word - 1, syllable: previousWord.length - 1 }
    }

    const previousLine = lines[line - 1]
    const lastWord = previousLine?.at(-1)

    return previousLine && lastWord
        ? {
              line: line - 1,
              word: previousLine.length - 1,
              syllable: lastWord.length - 1,
          }
        : null
}

/** How far through its line a place is, from 0 on its first syllable to 1 on its last. */
export function lineProgress(
    lines: readonly LyricsLine[],
    { line, word, syllable }: LyricsPlace
): number {
    const words = lines[line] ?? []
    const count = words.reduce((sum, syllables) => sum + syllables.length, 0)
    const before = words
        .slice(0, word)
        .reduce((sum, syllables) => sum + syllables.length, 0)

    return count > 1 ? (before + syllable) / (count - 1) : 0
}

export function syllableAt(
    lines: readonly LyricsLine[],
    { line, word, syllable }: LyricsPlace
): string | null {
    return lines[line]?.[word]?.[syllable] ?? null
}
