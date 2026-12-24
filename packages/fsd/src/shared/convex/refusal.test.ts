import { ConvexError } from 'convex/values'
import { expect, test } from 'vitest'
import { refusalMessage } from './refusal'

test('says what a refusal means', () => {
    expect(refusalMessage(new ConvexError({ code: 'ADMIN_ONLY' }))).toBe(
        'Only an admin can do that.'
    )
})

test.each([
    new Error('ADMIN_ONLY'),
    new ConvexError({ code: 'SOMETHING_ELSE' }),
    undefined,
])('shows nothing of any other failure', (error) => {
    expect(refusalMessage(error)).toBe('That did not work. Try again.')
})
