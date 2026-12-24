import type { Refusal } from '../refusal'

/** `maxLength` counts UTF-16 units, as the HTML attribute of that name does. */
export type TextBound = { field: string; maxLength: number; required: boolean }

export type BoundedText =
    { ok: true; text: string } | { ok: false; refusal: Refusal }

export function boundText(value: string, bound: TextBound): BoundedText {
    const text = value.trim()

    if (bound.required && text === '') {
        return {
            ok: false,
            refusal: { code: 'TEXT_REQUIRED', detail: bound.field },
        }
    }

    if (text.length > bound.maxLength) {
        return {
            ok: false,
            refusal: {
                code: 'TEXT_TOO_LONG',
                detail: `${bound.field}: max ${bound.maxLength}`,
            },
        }
    }

    return { ok: true, text }
}
