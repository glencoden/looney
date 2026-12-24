const LARGEST = 5.4
const LINE_WIDTH = 90
const ROWS = 2

/** The mean width of a letter of the bold typeface, in its own size. */
const LETTER_WIDTH = 0.58

/** A single word may be made of wide letters only. */
const WIDE_LETTER_WIDTH = 0.7

/** What a row loses where it breaks between two words. */
const FILL = 0.86

/**
 * The type size at which a line of lyrics takes two rows at most, in
 * hundredths of the screen's width.
 */
export function lineSize(text: string): number {
    const longestWord = Math.max(...text.split(' ').map((word) => word.length))

    return Math.min(
        LARGEST,
        (ROWS * LINE_WIDTH * FILL) / (text.length * LETTER_WIDTH),
        LINE_WIDTH / (longestWord * WIDE_LETTER_WIDTH)
    )
}
