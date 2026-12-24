import { expect, test } from 'vitest'
import { renderSetlistPdf } from './render'

const pagesOf = (pdf: Buffer) =>
    pdf.toString('latin1').match(/\/Type \/Page\b/g)?.length

const songs = (count: number) =>
    Array.from({ length: count }, (_, index) => ({
        artist: 'Die Ärzte',
        title: `Schöne Grüße ß ${index}`,
        isFavorite: index % 5 === 0,
    }))

const render = (count: number) =>
    renderSetlistPdf(
        {
            title: 'Größtes Fest',
            band: 'Band',
            genres: count ? [{ name: 'Rock', songs: songs(count) }] : [],
        },
        'band.test'
    )

test('takes as many pages as the songs need, with only its own font', async () => {
    const short = await render(40)

    expect(short.subarray(0, 5).toString()).toBe('%PDF-')
    expect(short.toString('latin1')).toContain('Poppins')
    expect(short.toString('latin1')).not.toContain('Helvetica')
    expect(pagesOf(short)).toBe(1)
    expect(pagesOf(await render(120))).toBe(2)
    expect(pagesOf(await render(0))).toBe(1)
})
