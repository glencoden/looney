import { PAUSE, SYLLABLE_BREAK, type LyricsLine } from './lyrics'

/**
 * How the old tool split its lyrics, where hyphens separated syllables and
 * were never shown. The band's clips carry one note for each syllable it made,
 * the empty ones at a doubled space or a word's edge included.
 */
export function legacyLines(lyrics: string): LyricsLine[] {
    if (!lyrics) {
        return []
    }

    return lyrics
        .replace(/\r/g, '\n')
        .replace(/\n\s*\n/g, '\n')
        .split('\n')
        .map((line) => line.split(' ').map((word) => word.split('-')))
}

/** The old tool's lyrics as stored ones with the same steps. Blank lines between verses stay. */
export function lyricsFromLegacy(lyrics: string): string {
    if (!lyrics) {
        return ''
    }

    return lyrics
        .replace(/\r\n?/g, '\n')
        .split(/(\n\s*\n|\n)/)
        .map((part, index) =>
            index % 2 === 0
                ? part.split(' ').map(wordFromLegacy).join(' ')
                : part === '\n'
                  ? part
                  : '\n\n'
        )
        .join('')
}

function wordFromLegacy(word: string): string {
    return (
        word
            .split('-')
            // Other white space, such as a tab, never began a word.
            .map((letters) => letters.trim().replace(/\s+/g, '_') || PAUSE)
            .join(SYLLABLE_BREAK)
            .replace(
                new RegExp(
                    `${SYLLABLE_BREAK}(?=${PAUSE})|(?<=${PAUSE})${SYLLABLE_BREAK}`,
                    'g'
                ),
                ''
            )
    )
}
