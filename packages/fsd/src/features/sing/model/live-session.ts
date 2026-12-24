import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { isLipOpen } from '@looney/domain/karaoke'
import { refusalCodeOf } from '@looney/domain/refusal'
import { useMutation, useQueries } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { ConvexError } from 'convex/values'
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { useIsCutOff } from '../../../shared/convex'
import { sessionPath } from '../lib/place'
import type { MyLip } from '../lib/standing'
import type { Failure, GuestSession, Song } from './guest-session'
import { readStored, readStoredJson, writeStored } from './stored'

type SessionContent = NonNullable<
    FunctionReturnType<typeof api.karaoke.guest.readSession>
>

/**
 * What the page asked the server for before the app ran: the answer of
 * `readSession` for the join code, or undefined where that failed.
 */
export type HeadStart = { joinCode: string; session: Promise<unknown> }

const REJOIN_MS = 5000
const SINGER = 'singer'

const answerOf = <Value>(result: Value | Error | undefined) =>
    result instanceof Error ? undefined : result

const isGone = (result: unknown) =>
    result instanceof ConvexError && refusalCodeOf(result.data) === 'NOT_FOUND'

/**
 * A session on the server, by its join code. `undefined` while nothing is
 * known of it, `null` where the code names none.
 *
 * The songs are remembered on the phone, so that scanning again shows the
 * list before the connection stands. The guest token is kept per session,
 * which makes this phone the same guest every time.
 */
export function useLiveSession(
    joinCode: string,
    headStart?: HeadStart
): GuestSession | null | undefined {
    const tokenKey = `guest.${joinCode}`
    const sessionKey = `session.${joinCode}`
    const [storedToken, setStoredToken] = useState(() => readStored(tokenKey))
    const [remembered] = useState(
        () => readStoredJson<SessionContent>(sessionKey) ?? undefined
    )
    const [early, setEarly] = useState<SessionContent | null>()
    const [singerName, setSingerName] = useState(() => readStored(SINGER) ?? '')
    const [signingUp, setSigningUp] = useState<MyLip[]>([])
    const [withdrawing, setWithdrawing] = useState<string[]>([])
    const [sentFeedback, setSentFeedback] = useState<string | null>(null)
    const [failure, setFailure] = useState<Failure | null>(null)
    const [joinAttempt, setJoinAttempt] = useState(0)
    const joining = useRef<Promise<string> | null>(null)
    // The token a join has just given, for an act that comes before the
    // render that knows it: asking again would make a second guest.
    const granted = useRef<string | null>(null)

    // `useQueries` subscribes anew for every new object, so this one must
    // stay the same whether or not the compiler memoizes this hook.
    const queries = useMemo(
        () => ({
            session: {
                query: api.karaoke.guest.readSession,
                args: { joinCode },
            },
            queue: { query: api.karaoke.guest.readQueue, args: { joinCode } },
            ...(storedToken !== null && {
                me: {
                    query: api.karaoke.guest.me,
                    args: { guestToken: storedToken },
                },
            }),
        }),
        [joinCode, storedToken]
    )
    const results = useQueries(queries)
    const join = useMutation(api.karaoke.guest.join)
    const addLip = useMutation(api.karaoke.guest.addLip)
    const withdrawLip = useMutation(api.karaoke.guest.withdrawLip)
    const setFeedback = useMutation(api.karaoke.guest.setFeedback)
    const isCutOff = useIsCutOff()

    const answered: SessionContent | null | undefined = answerOf(
        results.session
    )
    const session =
        answered !== undefined
            ? answered
            : early !== undefined
              ? early
              : remembered
    const queue: FunctionReturnType<typeof api.karaoke.guest.readQueue> =
        answerOf(results.queue)
    const me: FunctionReturnType<typeof api.karaoke.guest.me> | undefined =
        answerOf(results.me)
    // The session of this token was deleted: the phone is a stranger again.
    const isTokenDead = isGone(results.me)
    const token = isTokenDead ? null : storedToken
    const canJoin = token === null && answered?.endedAt === null && !isTokenDead

    function ensureToken(): Promise<string> {
        const known = token ?? granted.current

        if (known !== null) {
            return Promise.resolve(known)
        }

        joining.current ??= join({ joinCode })
            .then(({ guestToken }) => {
                granted.current = guestToken
                writeStored(tokenKey, guestToken)
                setStoredToken(guestToken)

                return guestToken
            })
            .finally(() => {
                joining.current = null
            })

        return joining.current
    }

    useEffect(() => {
        let isWanted = headStart?.joinCode === joinCode

        void headStart?.session.then((answer) => {
            if (isWanted) {
                setEarly(answer as SessionContent | null | undefined)
            }
        })

        return () => {
            isWanted = false
        }
    }, [headStart, joinCode])

    useEffect(() => {
        if (answered !== undefined) {
            writeStored(sessionKey, answered && JSON.stringify(answered))
        }
    }, [answered, sessionKey])

    useEffect(() => {
        if (!isTokenDead) {
            return
        }

        granted.current = null
        writeStored(tokenKey, null)
        // After the render that found it dead, not within it.
        queueMicrotask(() => setStoredToken(null))
    }, [isTokenDead, tokenKey])

    const becomeGuest = useEffectEvent(ensureToken)

    useEffect(() => {
        if (!canJoin) {
            return
        }

        let timer: ReturnType<typeof setTimeout> | undefined

        // A full hall is let in a few at a time: ask again.
        becomeGuest().catch(() => {
            timer = setTimeout(
                () => setJoinAttempt((attempt) => attempt + 1),
                REJOIN_MS
            )
        })

        return () => clearTimeout(timer)
    }, [canJoin, joinAttempt])

    if (!session) {
        return session
    }

    const serverLips = me?.lips ?? []
    const lips: MyLip[] = [
        ...serverLips.map(({ _id, song, singerName, status }) => ({
            _id,
            song,
            singerName,
            status:
                status === 'waiting' && withdrawing.includes(_id)
                    ? ('withdrawn' as const)
                    : status,
            isPending: false,
        })),
        // What the server has confirmed is no longer on its way.
        ...signingUp.filter(
            (pending) =>
                !serverLips.some(
                    ({ song, status }) =>
                        song._id === pending.song._id && isLipOpen(status)
                )
        ),
    ]

    function signUp(song: Song, name: string) {
        const lip: MyLip = {
            _id: `sending:${song._id}:${Date.now()}`,
            song,
            singerName: name.trim(),
            status: 'waiting',
            isPending: true,
        }

        setSigningUp((pending) => [...pending, lip])
        setSingerName(lip.singerName)
        writeStored(SINGER, lip.singerName)
        setFailure(null)

        ensureToken()
            .then((guestToken) =>
                addLip({
                    guestToken,
                    songId: song._id as Id<'song'>,
                    singerName: lip.singerName,
                })
            )
            .catch((error: unknown) =>
                setFailure({ kind: 'sign-up', song, error })
            )
            .finally(() =>
                setSigningUp((pending) =>
                    pending.filter(({ _id }) => _id !== lip._id)
                )
            )
    }

    function withdraw(lip: MyLip) {
        setWithdrawing((ids) => [...ids, lip._id])
        setFailure(null)

        ensureToken()
            .then((guestToken) =>
                withdrawLip({ guestToken, lipId: lip._id as Id<'lip'> })
            )
            .catch((error: unknown) =>
                setFailure({ kind: 'withdraw', song: lip.song, error })
            )
            .finally(() =>
                setWithdrawing((ids) => ids.filter((id) => id !== lip._id))
            )
    }

    function sendFeedback(feedback: string) {
        setSentFeedback(feedback.trim())

        return ensureToken()
            .then((guestToken) => setFeedback({ guestToken, feedback }))
            .then(() => {})
            .finally(() => setSentFeedback(null))
    }

    return {
        isDemo: false,
        title: session.title,
        band: session.band ?? '',
        startsAt: session.startsAt,
        endedAt: session.endedAt,
        songs: session.songs,
        queue: queue?.lipIds ?? [],
        turns: new Map(
            queue?.songs.map(({ songId, open, sung }) => [
                songId,
                { open, sung },
            ])
        ),
        lips,
        feedback: sentFeedback ?? me?.feedback ?? '',
        singerName: singerName || (serverLips.at(-1)?.singerName ?? ''),
        isGuest: token !== null || session.endedAt === null,
        isCutOff,
        joinLink: location.origin + sessionPath(joinCode),
        failure,
        dismissFailure: () => setFailure(null),
        signUp,
        withdraw,
        sendFeedback,
    }
}
