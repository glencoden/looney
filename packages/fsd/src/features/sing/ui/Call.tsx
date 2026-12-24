import { classes } from '../lib/classes'
import { CaretRightIcon } from './icons'
import { useEffect } from 'react'
import { standingText } from '../lib/standing-text'
import type { StandingLip } from '../lib/standing'
import { useTexts } from '../model/dictionary'
import { BigButton } from './BigButton'
import { Equalizer } from './MyLip'
import { Neon } from './Neon'

/** Along the top of a screen: where the guest's next lip stands. */
export function StandingBanner({
    lip,
    onShow,
}: {
    lip: StandingLip
    onShow: () => void
}) {
    const texts = useTexts()
    const { kind } = lip.standing

    return (
        <button
            type="button"
            onClick={onShow}
            className={classes(
                'relative flex h-14 w-full shrink-0 touch-manipulation items-center gap-3 border-b-2 border-black px-4 text-left outline-none',
                kind === 'live'
                    ? 'bg-black text-yellow-300 pressed:bg-blue-900'
                    : kind === 'up-next'
                      ? 'bg-accent text-black pressed:bg-yellow-200'
                      : 'bg-blue-950 text-white pressed:bg-blue-800'
            )}
        >
            {kind === 'live' && <Equalizer />}
            <span className="min-w-0 flex-1">
                <span className="block truncate text-base leading-5 font-bold">
                    {standingText(lip.standing, texts)}
                </span>
                <span className="block truncate text-xs leading-4 font-medium opacity-80">
                    {lip.song.title}
                </span>
            </span>
            <CaretRightIcon className="size-5 shrink-0" />
        </button>
    )
}

/**
 * Covers the app the moment the band calls the guest, until they have seen
 * it.
 */
export function CallOut({
    lip,
    onSeen,
}: {
    lip: StandingLip
    onSeen: () => void
}) {
    const texts = useTexts()
    const isLive = lip.standing.kind === 'live'

    useEffect(() => {
        navigator.vibrate?.(isLive ? [200, 100, 200, 100, 400] : [120, 80, 120])
    }, [isLive])

    return (
        <div
            role="alertdialog"
            aria-modal
            aria-label={isLive ? texts.call.live : texts.call.upNext}
            className={classes(
                'absolute inset-0 z-50 flex animate-fade-in flex-col px-6 pt-10 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center',
                isLive ? 'bg-blue-950 text-white' : 'bg-accent text-black'
            )}
        >
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3">
                {isLive ? (
                    <Neon
                        isFlickering
                        glow="pink"
                        className="animate-pop text-6xl"
                    >
                        {texts.call.live}
                    </Neon>
                ) : (
                    <p className="animate-pop font-display text-5xl leading-normal">
                        {texts.call.upNext}
                    </p>
                )}
                <p className="text-xl font-bold">
                    {isLive ? texts.call.liveDetail : texts.call.upNextDetail}
                </p>
                <div className="mt-4 w-full border-2 border-black bg-white p-4 text-black shadow-brutal">
                    <p className="truncate text-sm font-medium text-black/65">
                        {lip.singerName} · {lip.song.artist}
                    </p>
                    <p className="line-clamp-2 text-2xl leading-8 font-bold break-words">
                        {lip.song.title}
                    </p>
                    {!isLive && (
                        <p className="mt-1 text-sm font-bold text-pink-700">
                            {standingText(lip.standing, texts)}
                        </p>
                    )}
                </div>
            </div>
            <BigButton
                autoFocus
                look={isLive ? 'go' : 'stage'}
                size="main"
                onClick={onSeen}
            >
                {texts.call.ok}
            </BigButton>
        </div>
    )
}
