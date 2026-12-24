import { expect, test } from 'vitest'
import { isWithin } from './navigation'

test.each([
    ['/band/songs', true],
    ['/band/songs/123', true],
    ['/band/songs-archive', false],
    ['/band', false],
])('%s within /band/songs: %s', (pathname, expected) => {
    expect(isWithin(pathname, '/band/songs')).toBe(expected)
})
