import { expect, test } from 'vitest'
import { refusalCodeOf } from './refusal-code'

test('reads a known code', () => {
    expect(refusalCodeOf({ code: 'ADMIN_ONLY', detail: 'x' })).toBe(
        'ADMIN_ONLY'
    )
})

test.each([undefined, null, 'ADMIN_ONLY', {}, { code: 'SOMETHING_ELSE' }])(
    'does not take %j for a refusal',
    (data) => {
        expect(refusalCodeOf(data)).toBeNull()
    }
)
