export type Route =
    | { kind: 'demo' }
    | { kind: 'session'; joinCode: string }
    | { kind: 'old-join-link'; secret: string }
    | { kind: 'unknown' }

export const SCREENS = ['songs', 'mine', 'feedback'] as const

export type Screen = (typeof SCREENS)[number]

export type Sheet =
    | { kind: 'song'; songId: string }
    | { kind: 'withdraw'; lipId: string }
    | { kind: 'share' }

/** What of the app is on screen. It is the address's query, so that the back button undoes it. */
export type View = { screen: Screen; sheet: Sheet | null }

export const HOME: View = { screen: 'songs', sheet: null }

export function routeOf(pathname: string): Route {
    const [first, second, ...rest] = pathname.split('/').filter(Boolean)
    const key = second === undefined ? '' : decodeURIComponent(second)

    if (first === undefined) {
        return { kind: 'demo' }
    }

    if (key === '' || rest.length > 0) {
        return { kind: 'unknown' }
    }

    if (first === 'j') {
        return { kind: 'session', joinCode: key }
    }

    return first === 'start'
        ? { kind: 'old-join-link', secret: key }
        : { kind: 'unknown' }
}

export const sessionPath = (joinCode: string) =>
    `/j/${encodeURIComponent(joinCode)}`

function sheetOf(value: string | null): Sheet | null {
    const [kind, id = ''] = (value ?? '').split(':')

    if (kind === 'share') {
        return { kind }
    }

    if (kind === 'song' && id !== '') {
        return { kind, songId: id }
    }

    return kind === 'withdraw' && id !== '' ? { kind, lipId: id } : null
}

export function viewOf(search: string): View {
    const query = new URLSearchParams(search)
    const screen = SCREENS.find((name) => name === query.get('screen'))

    return { screen: screen ?? 'songs', sheet: sheetOf(query.get('sheet')) }
}

/** The query of a view, with its question mark, or nothing for home. */
export function queryOf({ screen, sheet }: View): string {
    const query = new URLSearchParams()

    if (screen !== 'songs') {
        query.set('screen', screen)
    }

    if (sheet) {
        const id =
            sheet.kind === 'song'
                ? sheet.songId
                : sheet.kind === 'withdraw'
                  ? sheet.lipId
                  : null

        query.set('sheet', id === null ? sheet.kind : `${sheet.kind}:${id}`)
    }

    const text = query.toString()

    return text === '' ? '' : `?${text}`
}

/**
 * The views the back button passes on its way home from a view, the view
 * itself last: home, then the screen, then the sheet on it.
 */
export function trailOf(view: View): View[] {
    const trail = [HOME]

    if (view.screen !== 'songs') {
        trail.push({ screen: view.screen, sheet: null })
    }

    if (view.sheet) {
        trail.push(view)
    }

    return trail
}

const isSame = (a: View, b: View) => queryOf(a) === queryOf(b)

export type Travel =
    /** The target lies behind: go back this many entries. */
    | { kind: 'back'; steps: number }
    /** The target lies ahead: add these entries. */
    | { kind: 'forward'; views: View[] }
    /** Neither: the target takes the place of the current entry. */
    | { kind: 'replace' }

/**
 * How the history gets from one view to another, so that the back button
 * afterwards closes a sheet first, then leaves the screen, and only then the
 * app. `behind` is the number of entries of this app behind the current one.
 */
export function travel(from: View, to: View, behind: number): Travel {
    const fromTrail = trailOf(from)
    const toTrail = trailOf(to)
    const back =
        fromTrail.length - 1 - fromTrail.findIndex((v) => isSame(v, to))

    if (back > 0 && back < fromTrail.length) {
        return back <= behind
            ? { kind: 'back', steps: back }
            : { kind: 'replace' }
    }

    const at = toTrail.findIndex((view) => isSame(view, from))

    return at === -1 || at === toTrail.length - 1
        ? { kind: 'replace' }
        : { kind: 'forward', views: toTrail.slice(at + 1) }
}
