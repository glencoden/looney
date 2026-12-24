/**
 * Stands between two syllables of a word in stored lyrics. No keyboard types
 * it, so a hyphen in lyrics is always a hyphen to be shown.
 */
export const SYLLABLE_BREAK = '\u2027'

/**
 * One step that lights nothing new. Each mark counts, whether it stands alone,
 * at a word's edge or inside a word, where it also separates syllables.
 */
export const PAUSE = '\u25cb'

const BREAKS = new RegExp(SYLLABLE_BREAK, 'g')
/** Where a break separates nothing: beside white space or a pause. */
const IDLE_BREAKS = new RegExp(
    `(?<![^\\s${PAUSE}])${SYLLABLE_BREAK}+|${SYLLABLE_BREAK}+(?![^\\s${PAUSE}])`,
    'g'
)
const SYLLABLE = new RegExp(`${PAUSE}|[^${SYLLABLE_BREAK}${PAUSE}]+`, 'g')
const MARK = new RegExp(`[${SYLLABLE_BREAK}${PAUSE}]`)
const TOKEN = /\S+/g
const LETTER_RUN = /[\p{L}\p{M}'’]+/gu

/** A word is its syllables, a line its words. A pause is an empty syllable. */
export type LyricsLine = string[][]

export function stripBreaks(text: string): string {
    return text.replace(BREAKS, '')
}

/** The lyrics as they are read, without breaks and pauses. */
export function plainLyrics(lyrics: string): string {
    return stripBreaks(lyrics)
        .split('\n')
        .map((line) =>
            line.includes(PAUSE)
                ? line.replaceAll(PAUSE, '').replace(/\s+/g, ' ').trim()
                : line
        )
        .join('\n')
}

export function normalizeLyrics(text: string): string {
    return text.replace(/\r\n?/g, '\n').replace(IDLE_BREAKS, '')
}

/** The lines the stage screen steps through, without the blank ones. */
export function parseLyrics(lyrics: string): LyricsLine[] {
    return normalizeLyrics(lyrics)
        .split('\n')
        .map((line) =>
            (line.match(TOKEN) ?? []).map((word) =>
                (word.match(SYLLABLE) ?? []).map((syllable) =>
                    syllable === PAUSE ? '' : syllable
                )
            )
        )
        .filter((line) => line.length > 0)
}

export function isPauseOnly(word: string): boolean {
    return stripBreaks(word).replaceAll(PAUSE, '') === ''
}

export function countSteps(lyrics: string): number {
    return parseLyrics(lyrics).flat(2).length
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
        MARK.test(word) ? word : word.replace(LETTER_RUN, change)
    )
}

/**
 * The distinct words long enough to have two syllables that carry no break and
 * no pause yet. A word somebody has marked stays as they marked it.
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

/**
 * Whether each split is an unsplit word of the lyrics, cut into parts and
 * otherwise untouched, and the lyrics keep every letter and pause with them.
 */
export function areSplitsOf(
    lyrics: string,
    splits: readonly string[]
): boolean {
    const known = new Set(unsplitWords(lyrics))

    return (
        splits.every(
            (split) =>
                known.has(stripBreaks(split)) &&
                split.split(SYLLABLE_BREAK).every((syllable) => syllable !== '')
        ) && stripBreaks(applySplits(lyrics, splits)) === stripBreaks(lyrics)
    )
}
