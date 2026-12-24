import type { ReactNode } from 'react'
import { Highlight } from '../../../shared/ui'

/**
 * The paper slip of a lip, as the band holds it on the board and the guest on
 * their phone: singer, artist, title.
 */
export function LipSlip({
    singerName,
    song,
    search = '',
    aside,
    lead,
    trail,
    overlay,
    mark,
    isDemo = false,
    isFresh = false,
    isRaised = false,
    isBare = false,
}: {
    singerName: string
    song: { artist: string; title: string }
    search?: string
    /** Beside the singer. */
    aside?: ReactNode
    /** Before the text, in place of the margin. */
    lead?: ReactNode
    /** After the text, in place of the margin. */
    trail?: ReactNode
    /** Laid over the whole slip. */
    overlay?: ReactNode
    /** Beside the title: the star of a favourite. */
    mark?: ReactNode
    isDemo?: boolean
    isFresh?: boolean
    isRaised?: boolean
    /** Lies in a box that draws border and shadow around more than the slip. */
    isBare?: boolean
}) {
    return (
        <div
            className={[
                'surface-paper relative flex h-24 bg-white select-none [-webkit-touch-callout:none]',
                !isBare && 'border-2 border-black',
                !isBare && (isRaised ? 'shadow-brutal-lg' : 'shadow-brutal'),
            ]
                .filter(Boolean)
                .join(' ')}
        >
            {isFresh && (
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 animate-arrive"
                />
            )}
            {isDemo && <div aria-hidden className="shimmer-border" />}
            {lead || <div className="w-4 shrink-0" />}
            <div className="relative flex min-w-0 flex-1 flex-col justify-center">
                <div className="flex items-baseline gap-2">
                    <span className="min-w-0 flex-1 truncate text-base leading-6 font-bold">
                        <Highlight text={singerName} search={search} />
                    </span>
                    {aside}
                </div>
                <span className="truncate text-xs leading-5 font-medium">
                    <Highlight text={song.artist} search={search} />
                </span>
                <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-lg leading-6 font-medium">
                        <Highlight text={song.title} search={search} />
                    </span>
                    {mark}
                </div>
            </div>
            {trail || <div className="w-4 shrink-0" />}
            {overlay}
        </div>
    )
}
