import type { LipStatus } from '@looney/domain/karaoke'
import { expect, test } from 'vitest'
import { calledLip, nextLip, standings, type MyLip } from './standing'

const lip = (id: string, status: LipStatus, isPending = false): MyLip => ({
    _id: id,
    song: { _id: `song-${id}`, artist: 'Artist', title: id },
    singerName: 'Ada',
    status,
    isPending,
})

test('a queued lip counts the lips called before it', () => {
    const [first, second] = standings(
        [lip('a', 'waiting'), lip('b', 'up-next')],
        ['x', 'b', 'y', 'z', 'a']
    )

    expect(first).toMatchObject({
        _id: 'b',
        standing: { kind: 'up-next', ahead: 1 },
    })
    expect(second).toMatchObject({
        _id: 'a',
        standing: { kind: 'waiting', ahead: 4 },
    })
})

test('a lip the queue does not hold yet has no place', () => {
    expect(standings([lip('a', 'waiting')], [])[0]!.standing).toEqual({
        kind: 'waiting',
        ahead: null,
    })
})

test('a lip still on its way to the server is being sent', () => {
    expect(standings([lip('a', 'waiting', true)], ['a'])[0]!.standing).toEqual({
        kind: 'sending',
    })
})

test('orders by what comes first for the guest', () => {
    const ordered = standings(
        [
            lip('old', 'sung'),
            lip('gone', 'withdrawn'),
            lip('late', 'waiting'),
            lip('new', 'waiting', true),
            lip('soon', 'up-next'),
            lip('now', 'live'),
            lip('early', 'waiting'),
        ],
        ['soon', 'early', 'late']
    )

    expect(ordered.map(({ _id }) => _id)).toEqual([
        'now',
        'soon',
        'early',
        'late',
        'new',
        'gone',
        'old',
    ])
})

test('the called lip is the one on stage, else the next one up', () => {
    const called = (...lips: MyLip[]) =>
        calledLip(standings(lips, ['b']))?._id ?? null

    expect(called(lip('a', 'live'), lip('b', 'up-next'))).toBe('a')
    expect(called(lip('b', 'up-next'), lip('c', 'waiting'))).toBe('b')
    expect(called(lip('c', 'waiting'), lip('d', 'sung'))).toBeNull()
})

test('the next lip is the open one whose turn comes first', () => {
    const next = (...lips: MyLip[]) =>
        nextLip(standings(lips, ['b', 'c']))?._id ?? null

    expect(next(lip('c', 'waiting'), lip('b', 'waiting'))).toBe('b')
    expect(next(lip('d', 'sung'), lip('c', 'waiting'))).toBe('c')
    expect(next(lip('d', 'sung'), lip('e', 'withdrawn'))).toBeNull()
})
