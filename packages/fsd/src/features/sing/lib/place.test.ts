import { expect, test } from 'vitest'
import {
    HOME,
    queryOf,
    routeOf,
    sessionPath,
    travel,
    viewOf,
    type View,
} from './place'

test.each([
    ['/', { kind: 'demo' }],
    ['/j/abc123', { kind: 'session', joinCode: 'abc123' }],
    ['/j/abc123/', { kind: 'session', joinCode: 'abc123' }],
    ['/start/old%20one', { kind: 'old-join-link', secret: 'old one' }],
    ['/j', { kind: 'unknown' }],
    ['/j/a/b', { kind: 'unknown' }],
    ['/elsewhere/x', { kind: 'unknown' }],
])('%s is %j', (pathname, route) => {
    expect(routeOf(pathname)).toEqual(route)
})

test('a join code survives its path', () => {
    expect(routeOf(sessionPath('a/b c'))).toEqual({
        kind: 'session',
        joinCode: 'a/b c',
    })
})

const mine: View = { screen: 'mine', sheet: null }
const feedback: View = { screen: 'feedback', sheet: null }
const song: View = { screen: 'songs', sheet: { kind: 'song', songId: 's1' } }
const withdraw: View = {
    screen: 'mine',
    sheet: { kind: 'withdraw', lipId: 'l1' },
}
const share: View = { screen: 'songs', sheet: { kind: 'share' } }

test.each([HOME, mine, feedback, song, withdraw, share])(
    'a view survives its query: %j',
    (view) => {
        expect(viewOf(queryOf(view))).toEqual(view)
    }
)

test('home has no query, and an unreadable query is home', () => {
    expect(queryOf(HOME)).toBe('')
    expect(viewOf('?screen=nowhere&sheet=song')).toEqual(HOME)
})

test.each<[string, View, View, number, ReturnType<typeof travel>]>([
    ['opening a sheet', HOME, song, 0, { kind: 'forward', views: [song] }],
    ['closing it', song, HOME, 1, { kind: 'back', steps: 1 }],
    ['changing screen', HOME, mine, 0, { kind: 'forward', views: [mine] }],
    ['going home', mine, HOME, 1, { kind: 'back', steps: 1 }],
    ['from one screen to the other', mine, feedback, 1, { kind: 'replace' }],
    ['from a sheet to a screen', song, mine, 1, { kind: 'replace' }],
    [
        'home from a sheet on a screen',
        withdraw,
        HOME,
        2,
        { kind: 'back', steps: 2 },
    ],
    [
        'a sheet on another screen',
        HOME,
        withdraw,
        0,
        { kind: 'forward', views: [mine, withdraw] },
    ],
    ['staying', mine, mine, 1, { kind: 'replace' }],
    // Opened by a link: nothing of the app lies behind.
    ['closing with nothing behind', song, HOME, 0, { kind: 'replace' }],
])('%s', (_name, from, to, behind, expected) => {
    expect(travel(from, to, behind)).toEqual(expected)
})
