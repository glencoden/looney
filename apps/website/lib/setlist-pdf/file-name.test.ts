import { expect, test } from 'vitest'
import { pdfDisposition } from './file-name'

test('keeps umlauts, with a plain name beside them', () => {
    expect(pdfDisposition('Müllers Straßenfest')).toBe(
        `attachment; filename="Muellers Strassenfest.pdf"; filename*=UTF-8''M%C3%BCllers%20Stra%C3%9Fenfest.pdf`
    )
})

test('leaves out what a header or a file name cannot hold', () => {
    expect(pdfDisposition('A/B: "C"\r\n')).toBe(
        `attachment; filename="A B C.pdf"; filename*=UTF-8''A%20B%20C.pdf`
    )
    expect(pdfDisposition('???')).toContain('filename="Setlist.pdf"')
    expect(pdfDisposition("McDonald’s 'n' (50%)")).toBe(
        `attachment; filename="McDonalds 'n' (50).pdf"; filename*=UTF-8''McDonald%E2%80%99s%20%27n%27%20%2850%25%29.pdf`
    )
})
