import { expect, test } from 'vitest'
import { dropTargetAt, pageForDrag, scrollStep } from './drop-target'

const geometry = {
    column: 'left',
    slotBottom: 200,
    withdrawTop: 700,
    listTop: { left: 240, right: 160 },
    count: { left: 2, right: 5 },
} as const

test.each([
    ['above the slot’s end', geometry, 150, 100, { place: 'live' }],
    ['on a list', geometry, 400, 350, { place: 'up-next', index: 1 }],
    ['past the last lip', geometry, 690, 660, { place: 'up-next', index: 2 }],
    ['at the bottom', geometry, 710, 660, { place: 'withdraw' }],
    [
        'at the bottom with a lip that cannot be withdrawn',
        { ...geometry, withdrawTop: null },
        710,
        660,
        { place: 'up-next', index: 2 },
    ],
    [
        'above the waiting list',
        { ...geometry, column: 'right' as const },
        100,
        50,
        { place: 'waiting', index: 0 },
    ],
    [
        'on a scrolled list',
        {
            ...geometry,
            column: 'right' as const,
            listTop: { left: 240, right: -272 },
        },
        200,
        160,
        { place: 'waiting', index: 4 },
    ],
])('%s', (_, at, y, cardTop, target) => {
    expect(dropTargetAt({ x: 0, y }, cardTop, at)).toEqual(target)
})

test.each([
    ['right', 200, 380, false, 'left'],
    ['right', 300, 380, false, 'right'],
    ['right', 200, 380, true, 'right'],
    ['right', 60, 380, true, 'left'],
    ['right', 14, 38, false, 'left'],
    ['right', 30, 38, false, 'right'],
    ['left', 140, 38, false, 'right'],
    ['left', 200, 14, true, 'left'],
    ['left', 350, 14, true, 'right'],
] as const)(
    'from the %s page, at %i from %i (turned: %s), shows the %s one',
    (page, x, fromX, hasTurned, expected) => {
        expect(pageForDrag(page, { x, fromX, width: 390, hasTurned })).toBe(
            expected
        )
    }
)

test('scrolls faster the nearer the end, and not in between', () => {
    expect(scrollStep(300, 100, 700)).toBe(0)
    expect(scrollStep(100, 100, 700)).toBeLessThan(scrollStep(150, 100, 700))
    expect(scrollStep(690, 100, 700)).toBeGreaterThan(0)
})
