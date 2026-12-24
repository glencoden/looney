import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import { BroadcastIcon } from '@phosphor-icons/react'
import { useEffect, useState, type ReactNode, type RefObject } from 'react'
import { useNow } from '../../../shared/calendar'
import { stopwatch } from '../lib/duration'
import type { Lip } from '../model/board'

export function LiveSlot({
    ref,
    lyricsResetAt,
    isDragging,
    isTarget,
    isLiveHeld,
    empty,
    children,
}: {
    ref: RefObject<HTMLDivElement | null>
    lyricsResetAt: number | null
    isDragging: boolean
    isTarget: boolean
    /** The lip in hand is the live one. */
    isLiveHeld: boolean
    empty: string
    /** The live card. */
    children: ReactNode
}) {
    const hasJustReset = useHasJustChanged(lyricsResetAt)

    return (
        <section
            aria-label="Live"
            className={cn(
                '-m-2 mb-1 border-4 p-1 transition-colors duration-100',
                children ? 'border-secondary bg-secondary' : 'border-white/40',
                isDragging && 'border-white bg-white/15',
                isTarget && 'border-accent bg-accent text-black'
            )}
        >
            <div className="flex h-7 items-center gap-2 px-1 pb-1">
                <BroadcastIcon weight="bold" className="size-5" />
                <Text
                    as="h2"
                    variant="support"
                    strong
                    aria-live="polite"
                    className={cn(
                        children && !isDragging && 'text-black',
                        isTarget && 'text-black'
                    )}
                >
                    {isDragging && isLiveHeld
                        ? 'Restart lyrics'
                        : isDragging
                          ? 'Call live'
                          : children && hasJustReset
                            ? 'Lyrics restarted'
                            : 'Live'}
                </Text>
            </div>
            <div ref={ref} className="h-24">
                {children || (
                    <div className="flex h-full items-center justify-center text-sm font-medium">
                        {empty}
                    </div>
                )}
            </div>
        </section>
    )
}

export function LiveFor({ lip }: { lip: Lip }) {
    return (
        <span
            role="timer"
            className="shrink-0 bg-black px-1.5 text-base leading-6 font-bold text-white tabular-nums"
        >
            {stopwatch(useNow() - (lip.liveAt ?? 0))}
        </span>
    )
}

const NOTICE_MS = 2500

function useHasJustChanged(value: number | null) {
    const [seen, setSeen] = useState(value)
    const [isRecent, setIsRecent] = useState(false)

    if (seen !== value) {
        setSeen(value)
        setIsRecent(true)
    }

    useEffect(() => {
        const timer = setTimeout(() => setIsRecent(false), NOTICE_MS)

        return () => clearTimeout(timer)
    }, [value])

    return isRecent
}
