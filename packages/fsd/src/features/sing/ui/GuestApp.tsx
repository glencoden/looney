import { isLipOpen } from '@looney/domain/karaoke'
import { classes } from '../lib/classes'
import { WifiSlashIcon, XIcon } from './icons'
import { lazy, Suspense, useEffect, useState } from 'react'
import { useSessionState } from '../../../entities/session'
import { useNow } from '../../../shared/calendar'
import { countdown } from '../lib/countdown'
import type { Sheet, View } from '../lib/place'
import { calledLip, nextLip, standings } from '../lib/standing'
import { useTexts } from '../model/dictionary'
import { failureText } from '../model/failure-text'
import type { GuestSession } from '../model/guest-session'
import { show } from '../model/place'
import { useWakeLock } from '../model/wake-lock'
import { BigButton } from './BigButton'
import { BottomSheet } from './BottomSheet'
import { CallOut, StandingBanner } from './Call'
import { Ended } from './Ended'
import { FeedbackForm } from './Feedback'
import { MySongs } from './MySongs'
import { NavBar } from './NavBar'
import { Neon } from './Neon'
import { SongList } from './SongList'
import { SongSheet } from './SongSheet'

const loadShareSheet = () => import('./ShareSheet')
const ShareSheet = lazy(loadShareSheet)

/** The whole of the app for one session, whichever kind it is. */
export function GuestApp({
    session,
    view,
    websiteUrl,
}: {
    session: GuestSession
    view: View
    websiteUrl?: string
}) {
    const texts = useTexts()
    const state = useSessionState(session)
    const lips = standings(session.lips, session.queue)
    const open = lips.filter(({ status }) => isLipOpen(status))
    const called = calledLip(lips)
    const next = nextLip(lips)
    const callKey = called && `${called._id}:${called.standing.kind}`
    const [seenCalls, setSeenCalls] = useState<string[]>([])

    // A sheet goes on showing what it showed while it slides away.
    const sheetKey = view.sheet && JSON.stringify(view.sheet)
    const [shownKey, setShownKey] = useState(sheetKey)

    if (sheetKey !== null && sheetKey !== shownKey) {
        setShownKey(sheetKey)
    }

    useWakeLock(called !== null)

    useEffect(() => {
        document.title = session.isDemo
            ? session.band
            : `${session.title} · ${session.band}`
    }, [session.isDemo, session.title, session.band])

    // The code to draw comes after the app, and before anyone asks for it.
    useEffect(() => {
        if (session.joinLink !== null) {
            const timer = setTimeout(loadShareSheet, 3000)

            return () => clearTimeout(timer)
        }
    }, [session.joinLink])

    if (state === 'ended') {
        return <Ended session={session} lips={lips} websiteUrl={websiteUrl} />
    }

    const shown = shownKey === null ? null : (JSON.parse(shownKey) as Sheet)
    const song =
        shown?.kind === 'song'
            ? session.songs.find(({ _id }) => _id === shown.songId)
            : undefined
    const withdrawn =
        shown?.kind === 'withdraw'
            ? lips.find(({ _id }) => _id === shown.lipId)
            : undefined
    const sharedLink = shown?.kind === 'share' ? session.joinLink : null
    const hasSheet = Boolean(song || withdrawn || sharedLink)
    const isSheetOpen = view.sheet !== null && hasSheet
    const { failure } = session
    const isFailureInSheet =
        isSheetOpen &&
        failure?.kind === 'sign-up' &&
        failure.song._id === song?._id

    const close = () => show({ ...view, sheet: null })
    const showScreen = (screen: View['screen']) => show({ screen, sheet: null })

    return (
        <>
            {session.isCutOff && (
                <p
                    role="status"
                    className="flex h-9 shrink-0 items-center gap-2 bg-black px-4 text-sm font-bold text-white"
                >
                    <WifiSlashIcon className="size-4 shrink-0" />
                    <span className="min-w-0 truncate">{texts.offline}</span>
                </p>
            )}
            {next && (called || view.screen !== 'mine') && (
                <StandingBanner lip={next} onShow={() => showScreen('mine')} />
            )}
            <main className="relative min-h-0 flex-1">
                <div
                    inert={view.screen !== 'songs'}
                    className={classes(
                        'absolute inset-0',
                        view.screen !== 'songs' && 'invisible'
                    )}
                >
                    <SongList
                        songs={session.songs}
                        ownSongIds={new Set(open.map(({ song }) => song._id))}
                        top={
                            <>
                                <header className="flex items-center gap-3 px-4 pt-3">
                                    <div className="min-w-0 flex-1">
                                        <Neon
                                            as="h1"
                                            isFlickering
                                            className="text-3xl break-words"
                                        >
                                            {session.band}
                                        </Neon>
                                        {!session.isDemo && (
                                            <p className="truncate pb-2 text-sm font-bold">
                                                {session.title}
                                            </p>
                                        )}
                                    </div>
                                    {session.isDemo && (
                                        <span className="shrink-0 -rotate-6 border-2 border-black bg-accent px-2 py-0.5 text-sm font-bold text-black shadow-brutal-sm">
                                            {texts.demo}
                                        </span>
                                    )}
                                </header>
                                {state === 'not-started' && (
                                    <StartsIn startsAt={session.startsAt} />
                                )}
                            </>
                        }
                        onChoose={({ _id }) =>
                            show({
                                screen: 'songs',
                                sheet: { kind: 'song', songId: _id },
                            })
                        }
                        onShare={
                            session.joinLink === null
                                ? undefined
                                : () =>
                                      show({
                                          screen: 'songs',
                                          sheet: { kind: 'share' },
                                      })
                        }
                    />
                </div>
                {view.screen === 'mine' && (
                    <div className="absolute inset-0">
                        <MySongs
                            lips={lips}
                            onPick={() => showScreen('songs')}
                            onWithdraw={({ _id }) =>
                                show({
                                    screen: 'mine',
                                    sheet: { kind: 'withdraw', lipId: _id },
                                })
                            }
                        />
                    </div>
                )}
                {view.screen === 'feedback' && (
                    <div className="absolute inset-0 flex animate-screen-in flex-col gap-5 overflow-y-auto overscroll-contain px-4 pt-5 pb-5">
                        <Neon as="h1" className="text-4xl">
                            {texts.feedback.title}
                        </Neon>
                        <FeedbackForm
                            session={session}
                            className="flex min-h-0 flex-1 flex-col gap-4"
                        />
                    </div>
                )}
            </main>
            {failure && !isFailureInSheet && (
                <div
                    role="alert"
                    className="flex shrink-0 items-stretch border-t-2 border-black bg-red-100 text-red-950"
                >
                    <button
                        type="button"
                        onClick={() =>
                            show(
                                failure.kind === 'sign-up'
                                    ? {
                                          screen: 'songs',
                                          sheet: {
                                              kind: 'song',
                                              songId: failure.song._id,
                                          },
                                      }
                                    : { screen: 'mine', sheet: null }
                            )
                        }
                        className="min-w-0 flex-1 touch-manipulation px-4 py-2 text-left text-sm font-medium outline-none pressed:bg-red-200"
                    >
                        <b className="block break-words">
                            {failure.kind === 'sign-up'
                                ? texts.signUp.failed(failure.song.title)
                                : texts.mine.withdrawFailed(failure.song.title)}
                        </b>
                        {failureText(failure.error, texts)}
                    </button>
                    <button
                        type="button"
                        aria-label={texts.dismiss}
                        onClick={session.dismissFailure}
                        className="flex w-12 shrink-0 touch-manipulation items-center justify-center outline-none pressed:bg-red-200"
                    >
                        <XIcon className="size-5" />
                    </button>
                </div>
            )}
            <NavBar
                screen={view.screen}
                openLips={open.length}
                isCalled={called !== null}
                onShow={showScreen}
            />
            <BottomSheet
                isOpen={isSheetOpen}
                label={
                    song?.title ??
                    (withdrawn
                        ? texts.mine.withdrawQuestion(withdrawn.song.title)
                        : texts.share.title)
                }
                onClose={close}
            >
                {song && (
                    <SongSheet
                        key={shownKey}
                        song={song}
                        session={session}
                        lips={lips}
                        isStarted={state === 'running'}
                        onClose={close}
                        onShowMine={() => showScreen('mine')}
                    />
                )}
                {withdrawn && (
                    <div className="flex flex-col gap-4 px-4 pt-3 pb-4">
                        <h2 className="text-2xl leading-8 font-bold break-words hyphens-auto">
                            {texts.mine.withdrawQuestion(withdrawn.song.title)}
                        </h2>
                        <div className="grid grid-cols-2 gap-3">
                            <BigButton look="calm" onClick={close}>
                                {texts.mine.keep}
                            </BigButton>
                            <BigButton
                                look="danger"
                                onClick={() => {
                                    session.withdraw(withdrawn)
                                    close()
                                }}
                            >
                                {texts.mine.withdrawConfirm}
                            </BigButton>
                        </div>
                    </div>
                )}
                {sharedLink && (
                    <Suspense fallback={<div className="h-[60dvh]" />}>
                        <ShareSheet
                            title={session.title}
                            joinLink={sharedLink}
                        />
                    </Suspense>
                )}
            </BottomSheet>
            {called && callKey && !seenCalls.includes(callKey) && (
                <CallOut
                    key={callKey}
                    lip={called}
                    onSeen={() => setSeenCalls((seen) => [...seen, callKey])}
                />
            )}
        </>
    )
}

function StartsIn({ startsAt }: { startsAt: number }) {
    const texts = useTexts()
    const now = useNow()

    return (
        <div className="mx-4 mt-2 mb-4 border-2 border-black bg-blue-950 px-4 pt-3 pb-1 text-center text-white shadow-brutal">
            <p className="text-sm font-bold">{texts.notStarted}</p>
            <Neon glow="pink" isFlickering className="text-6xl">
                <span role="timer">
                    {[...countdown(startsAt - now)].map((character, index) => (
                        <span
                            key={index}
                            className={classes(
                                'inline-block text-center',
                                character === ':' ? 'w-[0.3em]' : 'w-[0.58em]'
                            )}
                        >
                            {character}
                        </span>
                    ))}
                </span>
            </Neon>
        </div>
    )
}
