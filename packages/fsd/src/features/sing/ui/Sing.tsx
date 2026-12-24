import { api } from '@looney/api/convex'
import { ConvexProvider, ConvexReactClient, useQuery } from 'convex/react'
import { useEffect } from 'react'
import { dictionaryFor } from '../lib/dictionary'
import type { Route, View } from '../lib/place'
import { useDemoSession } from '../model/demo-session'
import { DictionaryContext, useTexts } from '../model/dictionary'
import { useLiveSession, type HeadStart } from '../model/live-session'
import { enterDemo, enterSession, usePlace } from '../model/place'
import { watchPresses } from '../model/press'
import { watchViewport } from '../model/viewport'
import { BigButton } from './BigButton'
import { Frame, Notice } from './Frame'
import { GuestApp } from './GuestApp'
import { Mishap } from './Mishap'
import { Neon } from './Neon'
import { SongListPending } from './SongList'

let client: ConvexReactClient | undefined

/** One connection, and none for the demo. */
const clientFor = (url: string) => (client ??= new ConvexReactClient(url))

/** The guest's app: a session by its join link, or the demo without one. */
export function Sing({
    convexUrl,
    websiteUrl,
    headStart,
}: {
    convexUrl: string
    /** Where the band is found once a session has ended. */
    websiteUrl?: string
    headStart?: HeadStart
}) {
    const { route, view } = usePlace()
    const texts = dictionaryFor(navigator.languages)

    useEffect(() => {
        document.documentElement.lang = texts.locale
    }, [texts.locale])

    useEffect(watchPresses, [])
    useEffect(watchViewport, [])

    return (
        <DictionaryContext value={texts}>
            <Frame>
                <Mishap fallback={<Broken />}>
                    <Screens
                        route={route}
                        view={view}
                        convexUrl={convexUrl}
                        websiteUrl={websiteUrl}
                        headStart={headStart}
                    />
                </Mishap>
            </Frame>
        </DictionaryContext>
    )
}

function Screens({
    route,
    view,
    convexUrl,
    websiteUrl,
    headStart,
}: {
    route: Route
    view: View
    convexUrl: string
    websiteUrl?: string
    headStart?: HeadStart
}) {
    return route.kind === 'demo' ? (
        <Demo view={view} />
    ) : route.kind === 'unknown' ? (
        <DeadEnd />
    ) : (
        <ConvexProvider client={clientFor(convexUrl)}>
            {route.kind === 'session' ? (
                <Session
                    key={route.joinCode}
                    joinCode={route.joinCode}
                    view={view}
                    websiteUrl={websiteUrl}
                    headStart={headStart}
                />
            ) : (
                <OldJoinLink secret={route.secret} />
            )}
        </ConvexProvider>
    )
}

/** Something threw. Loading the address again is all there is to offer. */
function Broken() {
    const texts = useTexts()

    return (
        <Notice
            action={
                <BigButton onClick={() => location.reload()}>
                    {texts.reload}
                </BigButton>
            }
        >
            {texts.failed}
        </Notice>
    )
}

function Demo({ view }: { view: View }) {
    return <GuestApp session={useDemoSession()} view={view} />
}

function Session({
    joinCode,
    view,
    websiteUrl,
    headStart,
}: {
    joinCode: string
    view: View
    websiteUrl?: string
    headStart?: HeadStart
}) {
    const session = useLiveSession(joinCode, headStart)

    if (session === undefined) {
        return <SongListPending />
    }

    return session === null ? (
        <DeadEnd />
    ) : (
        <GuestApp session={session} view={view} websiteUrl={websiteUrl} />
    )
}

/** Leads to the organization's open session, or lets the guest pick one. */
function OldJoinLink({ secret }: { secret: string }) {
    const texts = useTexts()
    const sessions = useQuery(api.karaoke.guest.listByLegacySecret, { secret })
    const only = sessions?.length === 1 ? sessions[0]!.joinCode : null
    const startOf = new Intl.DateTimeFormat(texts.locale, {
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
    })

    useEffect(() => {
        if (only !== null) {
            enterSession(only)
        }
    }, [only])

    if (sessions === undefined || only !== null) {
        return <SongListPending />
    }

    if (sessions === null) {
        return <DeadEnd />
    }

    if (sessions.length === 0) {
        return <Notice>{texts.join.none}</Notice>
    }

    return (
        <div className="flex h-full flex-col justify-end gap-5 overflow-y-auto px-4 pt-8 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <Neon as="h1" className="text-4xl">
                {texts.join.choose}
            </Neon>
            <ul className="flex flex-col gap-4">
                {sessions.map(({ joinCode, title, startsAt }) => (
                    <li key={joinCode}>
                        <button
                            type="button"
                            onClick={() => enterSession(joinCode)}
                            className="flex min-h-16 w-full touch-manipulation flex-col justify-center border-2 border-black bg-white px-4 py-2 text-left text-black shadow-brutal outline-none focus-visible:ring-2 focus-visible:ring-ring pressed:translate-x-1 pressed:translate-y-1 pressed:bg-yellow-300 pressed:shadow-none"
                        >
                            <span className="text-lg font-bold break-words">
                                {title}
                            </span>
                            <span className="text-sm font-medium text-black/65">
                                {startOf.format(startsAt)}
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    )
}

function DeadEnd() {
    const texts = useTexts()

    return (
        <Notice
            action={
                <BigButton onClick={enterDemo}>{texts.join.demo}</BigButton>
            }
        >
            {texts.join.unknown}
        </Notice>
    )
}
