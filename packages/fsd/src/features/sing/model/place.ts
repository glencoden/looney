import { useSyncExternalStore } from 'react'
import {
    HOME,
    queryOf,
    routeOf,
    sessionPath,
    trailOf,
    travel,
    viewOf,
    type Route,
    type View,
} from '../lib/place'

const listeners = new Set<() => void>()

/** The entries of this app behind the current one, kept in each entry. */
function behind(): number {
    const state: unknown = history.state

    return typeof state === 'object' && state !== null && 'behind' in state
        ? Number(state.behind) || 0
        : 0
}

/** A way back that has been asked for and not yet gone. */
let isGoingBack = false

function announce() {
    isGoingBack = false

    for (const listener of listeners) {
        listener()
    }
}

function push(view: View) {
    history.pushState(
        { behind: behind() + 1 },
        '',
        location.pathname + queryOf(view)
    )
}

function replace(address: string) {
    history.replaceState({ behind: behind() }, '', address)
}

/**
 * An address opened from outside has nothing of the app behind it, so the
 * back button would leave from a sheet. This lays the way home behind it.
 */
function layTrail() {
    if (history.state !== null) {
        return
    }

    const [, ...ahead] = trailOf(viewOf(location.search))

    history.replaceState({ behind: 0 }, '', location.pathname)
    ahead.forEach(push)
}

function subscribe(onChange: () => void) {
    if (listeners.size === 0) {
        layTrail()
        window.addEventListener('popstate', announce)
    }

    listeners.add(onChange)

    return () => {
        listeners.delete(onChange)

        if (listeners.size === 0) {
            window.removeEventListener('popstate', announce)
        }
    }
}

const readAddress = () => location.pathname + location.search

/** Where the app is. Changes with the back button too. */
export function usePlace(): { route: Route; view: View } {
    const address = useSyncExternalStore(subscribe, readAddress)
    const [pathname = '/', query = ''] = address.split('?')

    return { route: routeOf(pathname), view: viewOf(query) }
}

/** Shows a view, keeping the history such that back closes it. */
export function show(view: View) {
    // Until it has gone, the address is not where the app is: a second tap
    // on the same control would go back twice, and out of the app.
    if (isGoingBack) {
        return
    }

    const move = travel(viewOf(location.search), view, behind())

    if (move.kind === 'back') {
        // Announced by the popstate it causes.
        isGoingBack = true
        history.go(-move.steps)
        return
    }

    if (move.kind === 'forward') {
        move.views.forEach(push)
    } else {
        replace(location.pathname + queryOf(view))
    }

    announce()
}

export const closeSheet = (view: View) => show({ ...view, sheet: null })

/** Leaves an old join link for the session it leads to, for good. */
export function enterSession(joinCode: string) {
    replace(sessionPath(joinCode))
    announce()
}

export function enterDemo() {
    replace('/' + queryOf(HOME))
    announce()
}
