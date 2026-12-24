import { REFERENCE_LOGO_MAX_BYTES } from '@looney/domain/site'
import { expect, test } from 'vitest'
import { refusalOfLogo } from './logo-file'

test.each([
    ['image/svg+xml', REFERENCE_LOGO_MAX_BYTES, undefined],
    ['image/png', REFERENCE_LOGO_MAX_BYTES + 1, 'LOGO_TOO_LARGE'],
    ['text/plain', 10, 'LOGO_NOT_AN_IMAGE'],
    ['', 10, 'LOGO_NOT_AN_IMAGE'],
])('a file of type "%s" and %i bytes: %s', (type, size, code) => {
    expect(refusalOfLogo({ type, size })?.data.code).toBe(code)
})
