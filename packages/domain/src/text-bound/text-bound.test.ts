import { expect, test } from 'vitest'
import { boundText } from './text-bound'

const TITLE = { field: 'title', maxLength: 5, required: true }

test('trims, and measures what is left', () => {
    expect(boundText('  abcde ', TITLE)).toEqual({ ok: true, text: 'abcde' })
})

test('refuses beyond the maximum', () => {
    expect(boundText('abcdef', TITLE)).toEqual({
        ok: false,
        refusal: { code: 'TEXT_TOO_LONG', detail: 'title: max 5' },
    })
})

test('refuses blank only where text is required', () => {
    expect(boundText('  ', TITLE)).toEqual({
        ok: false,
        refusal: { code: 'TEXT_REQUIRED', detail: 'title' },
    })
    expect(boundText('  ', { ...TITLE, required: false })).toEqual({
        ok: true,
        text: '',
    })
})
