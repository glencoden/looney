import type { RefusalCode } from '../refusal'
import type { TextBound } from '../text-bound'

export const REFERENCE_NAME: TextBound = {
    field: 'referenceName',
    maxLength: 80,
    required: true,
}

export const REFERENCE_URL: TextBound = {
    field: 'referenceUrl',
    maxLength: 500,
    required: false,
}

export const REFERENCE_LOGO_MAX_BYTES = 512 * 1024

export const REFERENCE_LOGO_TYPES = [
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/svg+xml',
] as const

export type ReferenceLogoType = (typeof REFERENCE_LOGO_TYPES)[number]

export const isVectorLogo = (type: string) => type === 'image/svg+xml'

const startsWith = (bytes: Uint8Array, signature: number[], at = 0) =>
    signature.every((byte, index) => bytes[at + index] === byte)

const ascii = (text: string) => Array.from(text, (c) => c.charCodeAt(0))

function rasterTypeOf(bytes: Uint8Array): ReferenceLogoType | null {
    if (startsWith(bytes, [0x89, ...ascii('PNG\r\n'), 0x1a, 0x0a])) {
        return 'image/png'
    }

    if (startsWith(bytes, [0xff, 0xd8, 0xff])) {
        return 'image/jpeg'
    }

    if (
        startsWith(bytes, ascii('RIFF')) &&
        startsWith(bytes, ascii('WEBP'), 8)
    ) {
        return 'image/webp'
    }

    return null
}

/** The text of well-formed UTF-8, and null for anything else. */
function textOf(bytes: Uint8Array): string | null {
    let text = ''

    for (let at = 0; at < bytes.length;) {
        const lead = bytes[at]!
        const length =
            lead < 0x80
                ? 1
                : lead >> 5 === 0b110
                  ? 2
                  : lead >> 4 === 0b1110
                    ? 3
                    : lead >> 3 === 0b11110
                      ? 4
                      : 0
        let point = length === 1 ? lead : lead & (0xff >> (length + 1))

        if (length === 0 || at + length > bytes.length) {
            return null
        }

        for (let index = 1; index < length; index++) {
            const next = bytes[at + index]!

            if (next >> 6 !== 0b10) {
                return null
            }

            point = (point << 6) | (next & 0x3f)
        }

        if (point > 0x10ffff) {
            return null
        }

        text += String.fromCodePoint(point)
        at += length
    }

    return text
}

const SVG_START =
    /^\uFEFF?\s*(?:<\?xml[^>]*\?>\s*)?(?:<!--[\s\S]*?-->\s*)*(?:<!DOCTYPE[^>[]*>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg[\s>]/i

const UNSAFE_SVG = [
    // Elements that run or embed something.
    /<\s*(?:[\w-]+:)?(?:script|foreignObject|iframe|embed|object|audio|video|handler|listener|set|animate\w*)\b/i,
    // Event handler attributes.
    /[\s"'/]on[a-z]+\s*=/i,
    // Entities can spell any of the above.
    /<!ENTITY/i,
    /&#/,
    /javascript:/i,
    /@import/i,
]

const LINK = /(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi
const CSS_URL = /url\(\s*["']?([^"')]*)/gi
const EMBEDDED_RASTER = /^data:image\/(?:png|jpeg|webp);base64,/i

/** A link may only lead into the file itself, or hold a raster image. */
const staysInside = (target: string) =>
    target.startsWith('#') || EMBEDDED_RASTER.test(target)

/**
 * Whether the SVG draws and does nothing else: no script, no handler, nothing
 * loaded from elsewhere. It rejects rather than repairs, so a file that passes
 * is stored as it was sent.
 */
export function isSafeSvg(svg: string): boolean {
    if (!SVG_START.test(svg) || UNSAFE_SVG.some((rule) => rule.test(svg))) {
        return false
    }

    const targets = [
        ...Array.from(svg.matchAll(LINK), (m) => m[1] ?? m[2] ?? m[3] ?? ''),
        ...Array.from(svg.matchAll(CSS_URL), (m) => m[1] ?? ''),
    ]

    return targets.every((target) => staysInside(target.trim()))
}

type LogoRefusal = Extract<
    RefusalCode,
    'LOGO_TOO_LARGE' | 'LOGO_NOT_AN_IMAGE' | 'LOGO_UNSAFE'
>

export type InspectedLogo =
    { ok: true; type: ReferenceLogoType } | { ok: false; code: LogoRefusal }

/** Judges a file by its content, never by the type its sender named. */
export function inspectLogo(bytes: Uint8Array): InspectedLogo {
    if (bytes.length > REFERENCE_LOGO_MAX_BYTES) {
        return { ok: false, code: 'LOGO_TOO_LARGE' }
    }

    const raster = rasterTypeOf(bytes)

    if (raster) {
        return { ok: true, type: raster }
    }

    const text = textOf(bytes)

    if (text === null || !/<svg[\s>]/i.test(text)) {
        return { ok: false, code: 'LOGO_NOT_AN_IMAGE' }
    }

    return isSafeSvg(text)
        ? { ok: true, type: 'image/svg+xml' }
        : { ok: false, code: 'LOGO_UNSAFE' }
}
