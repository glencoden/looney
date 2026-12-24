/**
 * Stands between two syllables of a word in stored lyrics. No keyboard types
 * it, so a hyphen in lyrics is always a hyphen to be shown. Two in a row hold
 * the note: the stage screen advances once without new letters.
 */
export const SYLLABLE_BREAK = '\u2027'

const BREAKS = new RegExp(SYLLABLE_BREAK, 'g')
const BREAKS_AT_WORD_EDGE = new RegExp(
    `(?<!\\S)${SYLLABLE_BREAK}+|${SYLLABLE_BREAK}+(?!\\S)`,
    'g'
)
const TOKEN = /\S+/g
const LETTER_RUN = /[\p{L}\p{M}'’]+/gu

/** A word is its syllables, a line its words. */
export type LyricsLine = string[][]

export function stripBreaks(text: string): string {
    return text.replace(BREAKS, '')
}

export function normalizeLyrics(text: string): string {
    return text.replace(/\r\n?/g, '\n').replace(BREAKS_AT_WORD_EDGE, '')
}

/** The lines the stage screen steps through, without the blank ones. */
export function parseLyrics(lyrics: string): LyricsLine[] {
    return normalizeLyrics(lyrics)
        .split('\n')
        .map((line) =>
            (line.match(TOKEN) ?? []).map((word) => word.split(SYLLABLE_BREAK))
        )
        .filter((line) => line.length > 0)
}

/** `letterIndex` counts the word's characters without its breaks. */
export function hasBreakBefore(word: string, letterIndex: number): boolean {
    return toggledAt(word, letterIndex).hadBreak
}

/** Sets a break in front of a letter, or removes what stands there. */
export function toggleBreak(word: string, letterIndex: number): string {
    return toggledAt(word, letterIndex).word
}

function toggledAt(word: string, letterIndex: number) {
    const letters: { letter: string; breaks: string }[] = []
    let breaks = ''

    for (const character of word) {
        if (character === SYLLABLE_BREAK) {
            breaks += character
        } else {
            letters.push({ letter: character, breaks })
            breaks = ''
        }
    }

    const target = letters[letterIndex]
    const hadBreak = target !== undefined && target.breaks !== ''

    if (target && letterIndex > 0) {
        target.breaks = hadBreak ? '' : SYLLABLE_BREAK
    }

    return {
        hadBreak,
        word:
            letters
                .map(({ letter, breaks: before }) => before + letter)
                .join('') + breaks,
    }
}

/** Replaces every occurrence of a word that is written exactly so. */
export function replaceWord(lyrics: string, from: string, to: string): string {
    return lyrics.replace(TOKEN, (word) => (word === from ? to : word))
}

function mapUnsplitRuns(lyrics: string, change: (run: string) => string) {
    return lyrics.replace(TOKEN, (word) =>
        word.includes(SYLLABLE_BREAK) ? word : word.replace(LETTER_RUN, change)
    )
}

/**
 * The distinct words long enough to have two syllables that carry no break
 * yet. A word somebody has split stays as they split it.
 */
export function unsplitWords(lyrics: string): string[] {
    const words = new Set<string>()

    mapUnsplitRuns(lyrics, (run) => {
        if (Array.from(run).length > 2) {
            words.add(run)
        }

        return run
    })

    return [...words]
}

/** Puts split words in the place of the same words without breaks. */
export function applySplits(lyrics: string, splits: readonly string[]): string {
    const byWord = new Map(splits.map((split) => [stripBreaks(split), split]))

    return mapUnsplitRuns(lyrics, (run) => byWord.get(run) ?? run)
}

/** Whether each split is one of the words, cut into parts and otherwise untouched. */
export function areSplitsOf(
    words: readonly string[],
    splits: readonly string[]
): boolean {
    const known = new Set(words)

    return splits.every(
        (split) =>
            known.has(stripBreaks(split)) &&
            split.split(SYLLABLE_BREAK).every((syllable) => syllable !== '')
    )
}

/**
 * Lyrics of the old product, where a hyphen separated syllables and was never
 * shown. One at the edge of a word separates nothing, so it is a dash.
 */
export function lyricsFromHyphenated(text: string): string {
    return normalizeLyrics(
        text.replace(TOKEN, (word) => {
            const [, before = '', core = '', after = ''] =
                /^(-*)(.*?)(-*)$/su.exec(word) ?? []

            return before + core.replaceAll('-', SYLLABLE_BREAK) + after
        })
    )
}
