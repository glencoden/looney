const UMLAUTS: Record<string, string> = {
    ä: 'ae',
    ö: 'oe',
    ü: 'ue',
    Ä: 'Ae',
    Ö: 'Oe',
    Ü: 'Ue',
    ß: 'ss',
}

/** A header value that saves the PDF under the setlist's title. */
export function pdfDisposition(title: string): string {
    const name =
        title
            .replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ')
            .replace(/\s+/g, ' ')
            .trim() || 'Setlist'
    const ascii = name
        .replace(/[äöüÄÖÜß]/g, (letter) => UMLAUTS[letter]!)
        .normalize('NFKD')
        .replace(/[^\x20-\x7e]|%/g, '')
    const encoded = encodeURIComponent(name).replace(
        /['()*]/g,
        (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`
    )

    return `attachment; filename="${ascii}.pdf"; filename*=UTF-8''${encoded}.pdf`
}
