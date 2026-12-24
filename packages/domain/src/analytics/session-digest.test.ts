import { expect, test } from 'vitest'
import type { LipStatus } from '../karaoke'
import {
    averageWaitMs,
    digestSession,
    sumDigests,
    waitOf,
} from './session-digest'

const MINUTE = 60 * 1000

function lip(
    status: LipStatus,
    minute: number,
    given: {
        songId?: string
        guestId?: string
        isDemo?: boolean
        liveMinute?: number
    } = {}
) {
    const { songId = 'a', guestId, isDemo = false, liveMinute } = given

    return {
        songId,
        guestId,
        status,
        isDemo,
        createdAt: minute * MINUTE,
        liveAt: liveMinute === undefined ? undefined : liveMinute * MINUTE,
    }
}

test('counts by outcome, and a demo lip nowhere', () => {
    const { lips, songs } = digestSession(
        [
            lip('sung', 0),
            lip('no-show', 0),
            lip('waiting', 0, { songId: 'b' }),
            lip('up-next', 0, { songId: 'b' }),
            lip('withdrawn', 0, { songId: 'c' }),
            lip('sung', 0, { songId: 'd', isDemo: true }),
        ],
        null
    )

    expect(lips).toEqual({ sung: 1, noShow: 1, notCalled: 2, withdrawn: 1 })
    expect(songs).toEqual([
        { songId: 'a', sung: 1, noShow: 1, notCalled: 0, withdrawn: 0 },
        { songId: 'b', sung: 0, noShow: 0, notCalled: 2, withdrawn: 0 },
        { songId: 'c', sung: 0, noShow: 0, notCalled: 0, withdrawn: 1 },
    ])
})

test('waits only for a lip that was called, with a time', () => {
    expect(waitOf(lip('sung', 10, { liveMinute: 25 }))).toBe(15 * MINUTE)
    expect(waitOf(lip('no-show', 10, { liveMinute: 25 }))).toBe(15 * MINUTE)
    expect(waitOf(lip('sung', 10))).toBeNull()
    // Sent back by the band after it was live.
    expect(waitOf(lip('waiting', 10, { liveMinute: 25 }))).toBeNull()
})

test('counts the half hours from the first sign-up that stood', () => {
    const { signUpsByHalfHour } = digestSession(
        [
            lip('withdrawn', 0),
            lip('sung', 100),
            lip('sung', 129),
            lip('waiting', 160),
            lip('waiting', 100 + 24 * 60),
        ],
        null
    )

    expect(signUpsByHalfHour).toEqual([2, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1])
})

test('tells the guests who signed up from those who only joined', () => {
    const lips = [
        lip('sung', 0, { guestId: 'x' }),
        lip('waiting', 0, { guestId: 'x' }),
        lip('withdrawn', 0, { guestId: 'y' }),
    ]

    expect(digestSession(lips, 5).guests).toEqual({ joined: 5, signedUp: 1 })
    expect(digestSession(lips, null).guests).toBeNull()
})

test('sums sessions, and sets apart those without a sign-up', () => {
    const sum = sumDigests([
        digestSession([lip('sung', 0, { liveMinute: 10 })], 4),
        digestSession(
            [lip('sung', 0, { liveMinute: 30 }), lip('waiting', 45)],
            null
        ),
        digestSession([lip('withdrawn', 0)], 0),
        digestSession([], null),
    ])

    expect(sum).toMatchObject({
        sessions: 2,
        sessionsWithoutSignUps: 2,
        lips: { sung: 2, noShow: 0, notCalled: 1, withdrawn: 1 },
        signUpsByHalfHour: [2, 1],
        guests: { sessions: 1, joined: 4 },
        songs: [{ songId: 'a', sung: 2, notCalled: 1, withdrawn: 1 }],
    })
    expect(averageWaitMs(sum.waits)).toBe(20 * MINUTE)
    expect(sum.waits.longestMs).toBe(30 * MINUTE)
})

test('has no average and no guests where nothing was recorded', () => {
    const sum = sumDigests([digestSession([lip('sung', 0)], null)])

    expect(averageWaitMs(sum.waits)).toBeNull()
    expect(sum.guests).toBeNull()
})
