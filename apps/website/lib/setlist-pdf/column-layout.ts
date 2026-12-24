/**
 * A genre by the heights of its heading and its songs. Where it goes on in
 * another column, the heading is repeated.
 */
export type Block = {
    heading: { first: number; repeated: number }
    rows: number[]
}

export type Placement = {
    page: number
    column: number
    y: number
    block: number
    item: { heading: 'first' | 'repeated' } | { row: number }
}

export type ColumnPage = {
    columns: number
    gap: number
    /** Height of the columns on a page, counted from 0. */
    heightOf: (page: number) => number
}

const KEPT_WHOLE = 8
const BALANCE_STEP = 4

const sum = (heights: number[]) => heights.reduce((a, b) => a + b, 0)

function fill(
    blocks: Block[],
    { columns, gap, heightOf }: ColumnPage
): Placement[] {
    const placements: Placement[] = []
    let slot = 0
    let y = 0

    const pageOf = (someSlot: number) => Math.floor(someSlot / columns)
    const room = () => heightOf(pageOf(slot)) - y

    function place(block: number, item: Placement['item'], height: number) {
        placements.push({
            page: pageOf(slot),
            column: slot % columns,
            y,
            block,
            item,
        })
        y += height
    }

    function nextColumn() {
        slot += 1
        y = 0
    }

    blocks.forEach(({ heading, rows }, block) => {
        const whole = heading.first + sum(rows)
        const isKeptWhole = rows.length <= KEPT_WHOLE
        const start = isKeptWhole
            ? whole
            : heading.first + sum(rows.slice(0, 2))

        if (y > 0) {
            if (gap + start > room()) {
                nextColumn()
            } else {
                y += gap
            }
        }

        place(block, { heading: 'first' }, heading.first)

        rows.forEach((height, row) => {
            const isLast = row === rows.length - 1
            const isSecondToLast = row === rows.length - 2
            const needed = isSecondToLast ? height + rows[row + 1]! : height

            // The last song has its place beside the one before it.
            if (!isKeptWhole && !isLast && needed > room()) {
                nextColumn()
                place(block, { heading: 'repeated' }, heading.repeated)
            }

            place(block, { row }, height)
        })
    })

    return placements
}

const lastPageOf = (placements: Placement[]) => placements.at(-1)?.page ?? 0

/** Fills column after column, and levels the columns of the last page. */
export function layOutColumns(blocks: Block[], page: ColumnPage): Placement[] {
    const filled = fill(blocks, page)
    const last = lastPageOf(filled)
    const fullHeight = page.heightOf(last)

    for (
        let height = BALANCE_STEP;
        height < fullHeight;
        height += BALANCE_STEP
    ) {
        const levelled = fill(blocks, {
            ...page,
            heightOf: (index) =>
                index === last ? height : page.heightOf(index),
        })
        const isWithin = levelled.every(
            ({ page: index, y, block, item }) =>
                index < last ||
                y +
                    ('row' in item
                        ? blocks[block]!.rows[item.row]!
                        : blocks[block]!.heading[item.heading]) <=
                    height
        )

        if (lastPageOf(levelled) === last && isWithin) {
            return levelled
        }
    }

    return filled
}
