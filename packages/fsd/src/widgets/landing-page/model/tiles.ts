import { LETTERING, type Glyph } from './lettering'

/** The widest row of the references grid, which every narrower one divides. */
const ROW = 8
const FEWEST_GLYPHS = 4

export type Tile<Reference> =
    | { kind: 'reference'; reference: Reference }
    | { kind: 'glyph'; glyph: Glyph }

/**
 * Mixes the lettering's characters among the logos, in reading order and over
 * again where it takes more, so that the grid ends on a full row. Where a character lands depends on the number
 * of logos alone: the page is the same on every render.
 */
export function mixTiles<Reference>(
    references: readonly Reference[]
): Tile<Reference>[] {
    if (references.length === 0) {
        return []
    }

    const toFullRow = (ROW - (references.length % ROW)) % ROW
    const glyphCount = toFullRow < FEWEST_GLYPHS ? toFullRow + ROW : toFullRow
    const total = references.length + glyphCount
    const stride = Math.floor(total / glyphCount)
    const glyphAt = new Map(
        Array.from({ length: glyphCount }, (_, index) => [
            Math.floor((index * total) / glyphCount) +
                ((index * 5 + 2) % stride),
            LETTERING[index % LETTERING.length]!,
        ])
    )
    const waiting = [...references]

    return Array.from({ length: total }, (_, position): Tile<Reference> => {
        const glyph = glyphAt.get(position)

        return glyph
            ? { kind: 'glyph', glyph }
            : { kind: 'reference', reference: waiting.shift()! }
    })
}
