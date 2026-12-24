'use client'

import { authClient } from './client'
import { useEffect, useState } from 'react'

/**
 * Better Auth's session, offered to `ConvexProviderWithAuth` in place of the
 * component's own provider: a token fetch that cannot reach the deployment
 * is retried, and one that still fails re-arms auth later, where the
 * component's hook returns a `null` the Convex client treats as final.
 *
 * Re-arming works through identity: the provider calls `client.setAuth`
 * again whenever `fetchAccessToken` is a new function, so the function is
 * cached per session and arming round and replaced on purpose. A re-arm
 * never fires while a fetch is in flight, because Convex stops its socket
 * around a reauthentication fetch and a `setAuth` landing in between would
 * strand the socket.
 */

const RETRY_DELAYS_MS = [1000, 3000]
const REARM_DELAYS_MS = [5000, 15000, 60000] as const

type TokenAttempt =
    { token: string } | { token: null; reason: 'refused' | 'unreachable' }

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
}

async function requestToken(): Promise<TokenAttempt> {
    try {
        const { data, error } = await authClient.convex.token({
            fetchOptions: { throw: false },
        })

        if (data?.token) {
            return { token: data.token }
        }

        return {
            token: null,
            reason: error && error.status >= 500 ? 'unreachable' : 'refused',
        }
    } catch {
        return { token: null, reason: 'unreachable' }
    }
}

async function requestTokenWithRetry(): Promise<TokenAttempt> {
    let attempt = await requestToken()

    for (const delay of RETRY_DELAYS_MS) {
        if (attempt.token !== null || attempt.reason === 'refused') {
            break
        }

        await sleep(delay)
        attempt = await requestToken()
    }

    return attempt
}

type FetchAccessToken = () => Promise<string | null>

type Arming = {
    fetchAccessTokenFor: (key: string) => FetchAccessToken
    onRearm: (rearm: () => void) => void
    rearmNow: () => void
    dispose: () => void
}

function createArming(): Arming {
    let armedKey: string | null = null
    let armedFetch: FetchAccessToken | null = null
    let inFlight = 0
    let failures = 0
    let timer: ReturnType<typeof setTimeout> | null = null
    let rearm: (() => void) | null = null
    let rearmOnSettle = false

    function clearTimer() {
        if (timer !== null) {
            clearTimeout(timer)
            timer = null
        }
    }

    function scheduleRearm(delay: number) {
        clearTimer()
        timer = setTimeout(() => {
            timer = null
            rearm?.()
        }, delay)
    }

    async function fetchAccessToken(): Promise<string | null> {
        inFlight += 1
        clearTimer()

        let attempt: TokenAttempt

        try {
            attempt = await requestTokenWithRetry()
        } finally {
            inFlight -= 1
        }

        if (attempt.token !== null) {
            failures = 0
            rearmOnSettle = false
        } else if (attempt.reason === 'unreachable' && inFlight === 0) {
            const delay = rearmOnSettle
                ? 0
                : (REARM_DELAYS_MS[failures] ?? REARM_DELAYS_MS.at(-1)!)

            failures += 1
            rearmOnSettle = false
            scheduleRearm(delay)
        }

        return attempt.token
    }

    return {
        fetchAccessTokenFor(key) {
            if (armedKey !== key || armedFetch === null) {
                armedKey = key
                armedFetch = () => fetchAccessToken()
            }

            return armedFetch
        },
        onRearm(next) {
            rearm = next
        },
        rearmNow() {
            if (document.visibilityState !== 'visible') {
                return
            }

            if (inFlight > 0) {
                rearmOnSettle = true
                return
            }

            if (timer === null) {
                return
            }

            clearTimer()
            rearm?.()
        },
        dispose() {
            clearTimer()
            rearm = null
            rearmOnSettle = false
        },
    }
}

export function useBetterAuthForConvex() {
    const { data: session, isPending } = authClient.useSession()
    const sessionId = session?.session.id ?? null

    const [armCount, setArmCount] = useState(0)
    const [arming] = useState(createArming)

    const fetchAccessToken = arming.fetchAccessTokenFor(
        `${sessionId ?? ''}:${armCount}`
    )

    useEffect(() => {
        arming.onRearm(() => setArmCount((count) => count + 1))

        const rearmNow = () => arming.rearmNow()

        window.addEventListener('online', rearmNow)
        document.addEventListener('visibilitychange', rearmNow)

        return () => {
            window.removeEventListener('online', rearmNow)
            document.removeEventListener('visibilitychange', rearmNow)
            arming.dispose()
        }
    }, [arming])

    return {
        isLoading: isPending,
        isAuthenticated: Boolean(session?.session),
        fetchAccessToken,
    }
}
