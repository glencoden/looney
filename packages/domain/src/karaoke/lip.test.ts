import { describe, expect, test } from 'vitest'
import {
    canLipBecome,
    isLipOpen,
    LIP_STATUSES,
    retiredLipStatus,
    type LipStatus,
} from './lip'

test.each<[LipStatus, LipStatus[]]>([
    ['waiting', ['up-next', 'live', 'withdrawn']],
    ['up-next', ['waiting', 'live', 'withdrawn']],
    ['live', ['waiting', 'up-next', 'sung', 'no-show']],
    ['sung', []],
    ['no-show', []],
    ['withdrawn', []],
])('a lip that is %s can become %j', (from, expected) => {
    expect(LIP_STATUSES.filter((to) => canLipBecome(from, to))).toEqual(
        expected
    )
})

test('a lip is open until it was sung, missed or withdrawn', () => {
    expect(LIP_STATUSES.filter(isLipOpen)).toEqual([
        'waiting',
        'up-next',
        'live',
    ])
})

describe('the live lip, when the next one is called', () => {
    const at = (time: string) => Date.parse(`2027-01-15T${time}Z`)

    test.each([
        ['20:10:00.000', '20:12:59.999', 'no-show'],
        ['20:10:00.000', '20:13:00.000', 'sung'],
        // The clock's minutes wrap around in both.
        ['20:58:00.000', '21:00:30.000', 'no-show'],
        ['20:10:00.000', '21:10:30.000', 'sung'],
    ])('live from %s to %s was %s', (liveAt, now, expected) => {
        expect(retiredLipStatus(at(liveAt), at(now))).toBe(expected)
    })
})
