import { expect, test } from 'vitest'
import { lineSize } from './line-size'

test('lines of usual length share the largest size, long ones shrink to fit', () => {
    const [none, short, usual, long, longest] = [0, 12, 45, 75, 94].map(
        (length) => lineSize('sing it '.repeat(12).slice(0, length))
    )

    expect(none).toBe(short)
    expect(usual).toBe(short)
    expect(long).toBeLessThan(usual!)
    expect(longest).toBeLessThan(long!)
    expect(longest).toBeGreaterThan(2.5)
})

test('a word too long for a row shrinks its line', () => {
    expect(lineSize('Wackel'.repeat(6))).toBeLessThan(lineSize('Wackel'))
})
