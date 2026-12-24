import { expect, test } from 'vitest'
import { countSongTurns, signUpRefusal } from './guest'
import type { LipStatus } from './lip'

const lips = (...statuses: LipStatus[]) =>
    statuses.map((status, index) => ({ songId: `song${index}`, status }))

test('a guest has three open lips at most', () => {
    expect(signUpRefusal(lips('waiting', 'up-next'), 'new')).toBeNull()
    expect(signUpRefusal(lips('waiting', 'up-next', 'live'), 'new')).toBe(
        'LIP_LIMIT_REACHED'
    )
})

test('sung, missed and withdrawn lips do not count', () => {
    expect(
        signUpRefusal(
            lips('sung', 'no-show', 'withdrawn', 'waiting', 'live'),
            'new'
        )
    ).toBeNull()
})

test('a guest signs up for a song once at a time', () => {
    expect(signUpRefusal(lips('waiting'), 'song0')).toBe('SONG_ALREADY_CHOSEN')
    expect(signUpRefusal(lips('sung'), 'song0')).toBeNull()
})

test('counts the turns of each song', () => {
    const turns = countSongTurns([
        { songId: 'a', status: 'waiting' },
        { songId: 'a', status: 'live' },
        { songId: 'a', status: 'sung' },
        { songId: 'b', status: 'sung' },
        { songId: 'c', status: 'no-show' },
        { songId: 'd', status: 'withdrawn' },
    ])

    expect([...turns]).toEqual([
        ['a', { open: 2, sung: 1 }],
        ['b', { open: 0, sung: 1 }],
    ])
})
