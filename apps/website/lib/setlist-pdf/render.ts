import type {
    PublicSetlistContent,
    PublicSong,
} from '@looney/fsd/features/public-setlist'
import path from 'node:path'
import PDFDocument from 'pdfkit'
import { layOutColumns } from './column-layout'

const mm = (length: number) => (length * 72) / 25.4

const PAGE = { width: mm(210), height: mm(297) }
const MARGIN = mm(12)
const COLUMNS = 3
const COLUMN_GAP = mm(7)
const COLUMN_WIDTH =
    (PAGE.width - 2 * MARGIN - (COLUMNS - 1) * COLUMN_GAP) / COLUMNS
const STAR_WIDTH = mm(3.5)
const LOGO = { width: mm(34), height: mm(23) }
const HEADER_GAP = mm(8)
const FOOTER_LINE = PAGE.height - mm(14)
const CONTENT_BOTTOM = FOOTER_LINE - mm(4)

// The build leaves these paths alone; `outputFileTracingIncludes` in
// next.config.ts ships the files.
const file = (...segments: string[]) =>
    path.join(/* turbopackIgnore: true */ process.cwd(), ...segments)

const FONT = {
    regular: file('assets/fonts/Poppins-Regular.ttf'),
    strong: file('assets/fonts/Poppins-SemiBold.ttf'),
    heading: file('assets/fonts/Poppins-Black.ttf'),
}
const LOGO_FILE = file('../../packages/ui/src/assets/logo-black.png')

// Poppins stands in tall lines; the negative gaps close them.
const STYLE = {
    title: { font: FONT.heading, size: 24, lineGap: -7 },
    genre: { font: FONT.heading, size: 11, lineGap: -3 },
    artist: { font: FONT.regular, size: 7.5, lineGap: -2 },
    song: { font: FONT.strong, size: 9, lineGap: -2.5 },
    note: { font: FONT.strong, size: 9, lineGap: 0 },
    footer: { font: FONT.strong, size: 8, lineGap: 0 },
}
const GENRE_RULE_OFFSET = 4
const GENRE_SPACE = 9
const SONG_SPACE = 3.5

type Style = keyof typeof STYLE

function createPen(doc: PDFKit.PDFDocument) {
    function setStyle(style: Style) {
        doc.font(STYLE[style].font).fontSize(STYLE[style].size)

        return { lineGap: STYLE[style].lineGap }
    }

    return {
        heightOf: (text: string, style: Style, width: number) =>
            doc.heightOfString(text, { ...setStyle(style), width }),
        write: (
            text: string,
            style: Style,
            x: number,
            y: number,
            options: { width: number; align?: 'left' | 'right' }
        ) => {
            doc.text(text, x, y, { ...setStyle(style), ...options })
        },
        rule: (x: number, y: number, width: number, weight: number) => {
            doc.moveTo(x, y)
                .lineTo(x + width, y)
                .lineWidth(weight)
                .stroke()
        },
        star: (centerX: number, centerY: number, radius: number) => {
            const points = Array.from({ length: 10 }, (_, index) => {
                const angle = (index * Math.PI) / 5 - Math.PI / 2
                const reach = index % 2 === 0 ? radius : radius * 0.45

                return [
                    centerX + reach * Math.cos(angle),
                    centerY + reach * Math.sin(angle),
                ]
            })

            doc.polygon(...points).fill()
        },
    }
}

type Pen = ReturnType<typeof createPen>

/** Returns where the content below it starts. */
function drawHeader(
    doc: PDFKit.PDFDocument,
    pen: Pen,
    { title, genres }: PublicSetlistContent
) {
    const x = MARGIN + LOGO.width + HEADER_GAP
    const width = PAGE.width - MARGIN - x
    const hasFavorite = genres.some(({ songs }) =>
        songs.some(({ isFavorite }) => isFavorite)
    )
    const titleHeight = pen.heightOf(title, 'title', width)
    const noteHeight = hasFavorite ? mm(7) : 0
    const height = Math.max(LOGO.height, titleHeight + noteHeight)
    const top = MARGIN + (height - titleHeight - noteHeight) / 2

    doc.image(LOGO_FILE, MARGIN, MARGIN + (height - LOGO.height) / 2, {
        fit: [LOGO.width, LOGO.height],
    })
    pen.write(title, 'title', x, top, { width })

    if (hasFavorite) {
        const noteTop = top + titleHeight + mm(2)

        pen.star(x + mm(1.5), noteTop + 6, mm(1.5))
        pen.write('Unsere Empfehlungen', 'note', x + mm(5), noteTop, { width })
    }

    return MARGIN + height + mm(7)
}

function drawSong(
    pen: Pen,
    { artist, title, isFavorite }: PublicSong,
    x: number,
    y: number
) {
    const width = COLUMN_WIDTH - STAR_WIDTH

    if (isFavorite) {
        pen.star(x + mm(1.3), y + 5.5, mm(1.3))
    }

    pen.write(artist, 'artist', x + STAR_WIDTH, y, { width })
    pen.write(
        title,
        'song',
        x + STAR_WIDTH,
        y + pen.heightOf(artist, 'artist', width),
        { width }
    )
}

function drawFooters(
    doc: PDFKit.PDFDocument,
    pen: Pen,
    band: string,
    website: string
) {
    const { count } = doc.bufferedPageRange()
    const width = PAGE.width - 2 * MARGIN
    const y = FOOTER_LINE + mm(2)

    for (let page = 0; page < count; page += 1) {
        doc.switchToPage(page)
        pen.rule(MARGIN, FOOTER_LINE, width, 0.75)
        pen.write(band, 'footer', MARGIN, y, { width: width / 2 })
        pen.write(
            count > 1 ? `${website}   ${page + 1}/${count}` : website,
            'footer',
            MARGIN + width / 2,
            y,
            { width: width / 2, align: 'right' }
        )
    }
}

/** The public setlist page as an A4 document in black. */
export async function renderSetlistPdf(
    setlist: PublicSetlistContent,
    /** Address of the website as people type it. */
    website: string
): Promise<Buffer<ArrayBuffer>> {
    const doc = new PDFDocument({
        size: 'A4',
        margin: 0,
        bufferPages: true,
        font: FONT.regular,
        lang: 'de',
        displayTitle: true,
        info: { Title: setlist.title, Author: setlist.band },
    })
    const chunks: Uint8Array[] = []
    const finished = new Promise<void>((resolve, reject) => {
        doc.on('data', (chunk: Uint8Array) => chunks.push(chunk))
        doc.on('end', resolve)
        doc.on('error', reject)
    })
    const pen = createPen(doc)
    const contentTop = drawHeader(doc, pen, setlist)
    const topOf = (page: number) => (page === 0 ? contentTop : MARGIN)
    const songWidth = COLUMN_WIDTH - STAR_WIDTH
    const repeatedName = (name: string) => `${name} (weiter)`

    const headingHeight = (text: string) =>
        pen.heightOf(text, 'genre', COLUMN_WIDTH) + GENRE_SPACE

    const blocks = setlist.genres.map(({ name, songs }) => ({
        heading: {
            first: headingHeight(name),
            repeated: headingHeight(repeatedName(name)),
        },
        rows: songs.map(
            ({ artist, title }) =>
                pen.heightOf(artist, 'artist', songWidth) +
                pen.heightOf(title, 'song', songWidth) +
                SONG_SPACE
        ),
    }))
    const placements = layOutColumns(blocks, {
        columns: COLUMNS,
        gap: mm(4),
        heightOf: (page) => CONTENT_BOTTOM - topOf(page),
    })

    for (const { page, column, y: offset, block, item } of placements) {
        while (doc.bufferedPageRange().count <= page) {
            doc.addPage()
        }

        doc.switchToPage(page)

        const { name, songs } = setlist.genres[block]!
        const x = MARGIN + column * (COLUMN_WIDTH + COLUMN_GAP)
        const y = topOf(page) + offset

        if ('row' in item) {
            drawSong(pen, songs[item.row]!, x, y)
            continue
        }

        const text = item.heading === 'first' ? name : repeatedName(name)

        pen.write(text, 'genre', x, y, { width: COLUMN_WIDTH })
        pen.rule(
            x,
            y + headingHeight(text) - GENRE_SPACE + GENRE_RULE_OFFSET,
            COLUMN_WIDTH,
            1.25
        )
    }

    if (setlist.genres.length === 0) {
        pen.write('Noch keine Songs', 'note', MARGIN, contentTop, {
            width: COLUMN_WIDTH,
        })
    }

    drawFooters(doc, pen, setlist.band, website)
    doc.end()
    await finished

    return Buffer.concat(chunks)
}
