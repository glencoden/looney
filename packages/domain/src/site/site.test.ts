import { expect, test } from 'vitest'
import {
    contactMail,
    inspectLogo,
    isSafeSvg,
    REFERENCE_LOGO_MAX_BYTES,
} from '.'

const bytesOf = (ascii: string) =>
    Uint8Array.from(ascii, (character) => character.charCodeAt(0))
const svg = (inner: string, attributes = '') =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"${attributes}>${inner}</svg>`

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0])
const WEBP = bytesOf('RIFF\0\0\0\0WEBPVP8 ')

test('a logo is known by its content', () => {
    expect(inspectLogo(PNG)).toEqual({ ok: true, type: 'image/png' })
    expect(inspectLogo(JPEG)).toEqual({ ok: true, type: 'image/jpeg' })
    expect(inspectLogo(WEBP)).toEqual({ ok: true, type: 'image/webp' })
    expect(inspectLogo(bytesOf(svg('<path d="M0 0h10v10z"/>')))).toEqual({
        ok: true,
        type: 'image/svg+xml',
    })
})

test('what is no image, too large or unsafe is told apart', () => {
    const refusal = (bytes: Uint8Array) => {
        const inspected = inspectLogo(bytes)

        return inspected.ok ? null : inspected.code
    }

    expect(refusal(bytesOf('<html><body>hello</body></html>'))).toBe(
        'LOGO_NOT_AN_IMAGE'
    )
    expect(refusal(bytesOf('GIF89a'))).toBe('LOGO_NOT_AN_IMAGE')
    expect(refusal(new Uint8Array([0xff, 0xfe, 0x00, 0xd8]))).toBe(
        'LOGO_NOT_AN_IMAGE'
    )
    expect(refusal(new Uint8Array(0))).toBe('LOGO_NOT_AN_IMAGE')
    expect(refusal(new Uint8Array([...bytesOf('<svg>'), 0xc3]))).toBe(
        'LOGO_NOT_AN_IMAGE'
    )
    expect(refusal(new Uint8Array(REFERENCE_LOGO_MAX_BYTES + 1))).toBe(
        'LOGO_TOO_LARGE'
    )
    expect(refusal(bytesOf(svg('<script>alert(1)</script>')))).toBe(
        'LOGO_UNSAFE'
    )
})

test('an svg that only draws is safe', () => {
    for (const safe of [
        svg('<path d="M0 0h10v10z" fill="#f0f"/>'),
        `<?xml version="1.0" encoding="utf-8"?><!-- made by hand -->\n${svg('<g/>')}`,
        `<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">${svg('<g/>')}`,
        svg(
            '<defs><linearGradient id="a"/></defs><rect fill="url(#a)"/><use href="#a"/>'
        ),
        svg('<image href="data:image/png;base64,iVBORw0KGgo="/>'),
        svg('<style>.a{fill:red}</style><rect class="a"/>'),
        svg('<text>Rock on</text>'),
    ]) {
        expect(isSafeSvg(safe), safe).toBe(true)
    }
})

test('an svg that runs or loads anything is not', () => {
    for (const unsafe of [
        svg('<script>alert(1)</script>'),
        svg('<svg:script xmlns:svg="http://www.w3.org/2000/svg"/>'),
        svg('<rect onclick="alert(1)"/>'),
        svg('<rect/>', ' onload="alert(1)"'),
        svg('<rect/>', '\nonload=alert(1)'),
        svg('<a href="javascript:alert(1)"><rect/></a>'),
        svg('<a href="&#106;avascript:alert(1)"><rect/></a>'),
        svg('<a href="https://example.com"><rect/></a>'),
        svg('<image href="https://example.com/track.png"/>'),
        svg('<image xlink:href=//example.com/track.png />'),
        svg('<image href="data:image/svg+xml;base64,PHN2Zz4="/>'),
        svg('<use href="https://example.com/a.svg#b"/>'),
        svg('<foreignObject><body/></foreignObject>'),
        svg('<style>@import "https://example.com/a.css";</style>'),
        svg('<rect style="fill:url(https://example.com/a.svg#b)"/>'),
        svg('<set attributeName="href" to="javascript:alert(1)"/>'),
        svg('<animate attributeName="href" values="javascript:alert(1)"/>'),
        `<!DOCTYPE svg [<!ENTITY x "<script>alert(1)</script>">]>${svg('&x;')}`,
        '<html><svg></svg></html>',
        'plain text <svg>',
    ]) {
        expect(isSafeSvg(unsafe), unsafe).toBe(false)
    }
})

test('the mail names who wrote, the occasion and how to answer', () => {
    expect(
        contactMail({
            name: 'Ada',
            email: 'ada@example.com',
            message: 'Wir heiraten.\nSpielt ihr?',
            eventDate: '2027-06-12',
            eventPlace: 'Hamburg',
        })
    ).toEqual({
        subject: 'Anfrage von Ada',
        text: [
            'Ada (ada@example.com) hat über die Website geschrieben.',
            'Datum: 12.06.2027\nOrt: Hamburg',
            'Wir heiraten.\nSpielt ihr?',
            'Eine Antwort auf diese Mail geht an ada@example.com.',
        ].join('\n\n'),
    })

    expect(
        contactMail({ name: 'Ada', email: 'a@b.de', message: 'Hallo' }).text
    ).toBe(
        'Ada (a@b.de) hat über die Website geschrieben.\n\nHallo\n\nEine Antwort auf diese Mail geht an a@b.de.'
    )
})

test('an svg in UTF-8 is read as its text', () => {
    // "<svg>ü€𝄞</svg>" encoded by hand, since this package has no encoder.
    const encoded = new Uint8Array([
        ...bytesOf('<svg>'),
        0xc3,
        0xbc,
        0xe2,
        0x82,
        0xac,
        0xf0,
        0x9d,
        0x84,
        0x9e,
        ...bytesOf('</svg>'),
    ])

    expect(inspectLogo(encoded)).toEqual({ ok: true, type: 'image/svg+xml' })
})
