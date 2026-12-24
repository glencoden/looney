import { expect, test } from 'vitest'
import { songHint } from './song-hint'

test('a song nobody chose needs no hint', () => {
    expect(songHint(undefined, 0)).toBeNull()
})

test('having been sung matters more than waiting', () => {
    expect(songHint({ open: 2, sung: 1 }, 0)).toEqual({ kind: 'sung' })
})

test('counts the others who wait with it', () => {
    expect(songHint({ open: 2, sung: 0 }, 0)).toEqual({
        kind: 'queued',
        count: 2,
    })
    expect(songHint({ open: 2, sung: 0 }, 1)).toEqual({
        kind: 'queued',
        count: 1,
    })
    expect(songHint({ open: 1, sung: 0 }, 1)).toBeNull()
})
