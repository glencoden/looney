import type { LyricsLine } from '@looney/domain/catalog'
import {
    lineParts,
    lineProgress,
    lineText,
    type LyricsPlace,
} from '@looney/domain/stage'
import { cn } from '@looney/ui/lib/utils'
import type { CSSProperties } from 'react'
import { QrCode } from '../../../shared/ui'
import { lineSize } from '../lib/line-size'
import { useStageBeat } from '../model/stage'
import type { StageTool, StageView } from '../model/stage-tool'
import { Neon } from './Neon'

const TITLE_WORDS = 2

/**
 * Four lines in rows of equal height, of which three are in sight. While the
 * current line is sung the block slides up by one row, so that at its end the
 * next line already stands where the current one was, and taking its place
 * moves nothing.
 */
export function Lyrics({
    view: { singerName, artist, title, lines, joinUrl },
    tool,
}: {
    view: Extract<StageView, { name: 'lyrics' }>
    tool: StageTool
}) {
    const { place } = useStageBeat(tool)
    const progress = lineProgress(lines, place)
    const isTitleShown = place.line === 0 && place.word < TITLE_WORDS

    return (
        <main className="h-full bg-blue-950">
            <div className="absolute inset-x-0 top-[4vh] h-[72vh] overflow-hidden mask-[linear-gradient(transparent,#000_5%,#000_97%,transparent)]">
                <div
                    className={cn(
                        'h-full',
                        progress > 0 &&
                            'transition-transform duration-300 ease-out'
                    )}
                    style={{ transform: `translateY(${-progress * 24}vh)` }}
                >
                    <Row
                        line={lines[place.line - 1]}
                        className="text-white/25"
                    />
                    <Row line={lines[place.line]} place={place} />
                    <Row
                        line={lines[place.line + 1]}
                        className="text-white/65"
                    />
                    <Row
                        line={lines[place.line + 2]}
                        className="text-white/65"
                    />
                </div>
            </div>
            <header
                className={cn(
                    'absolute inset-x-0 top-0 flex h-[28vh] flex-col items-center justify-center px-[5vw] text-center transition-opacity duration-1000',
                    !isTitleShown && 'opacity-0'
                )}
            >
                <p className="line-clamp-1 text-[calc(2.4*var(--u))] leading-snug font-medium text-blue-200">
                    {artist}
                </p>
                <h1 className="line-clamp-2 text-[calc(4.2*var(--u))] leading-tight font-bold text-pink-400">
                    {title}
                </h1>
            </header>
            <footer className="absolute inset-x-[2.5vw] bottom-[3vh] flex h-[18vh] items-end justify-between gap-[4vw]">
                <p className="line-clamp-1 min-w-0 pb-[1vh] text-[calc(2.4*var(--u))] leading-snug font-medium text-blue-300">
                    {singerName}
                </p>
                {joinUrl && (
                    <div className="flex h-full shrink-0 items-center gap-[calc(1.6*var(--u))]">
                        <Neon className="text-[calc(2.2*var(--u))]">
                            Scan me to sing!
                        </Neon>
                        <div className="aspect-square h-full">
                            <QrCode value={joinUrl} title="Join code" />
                        </div>
                    </div>
                )}
            </footer>
        </main>
    )
}

function Row({
    line,
    place,
    className,
}: {
    line: LyricsLine | undefined
    /** Only on the line that is being sung. */
    place?: LyricsPlace
    className?: string
}) {
    const text = line ? lineText(line) : ''
    const { sung, rest } =
        line && place ? lineParts(line, place) : { sung: '', rest: text }
    const size = { '--size': lineSize(text) } as CSSProperties

    return (
        <p
            data-lyrics-row
            className={cn(
                'flex h-[24vh] items-center justify-center px-[5vw] text-center text-[calc(var(--size)*var(--u))] leading-[1.08] font-bold',
                className
            )}
            style={size}
        >
            <span className="text-balance">
                {sung && (
                    <mark className="bg-transparent text-yellow-400">
                        {sung}
                    </mark>
                )}
                {rest}
            </span>
        </p>
    )
}
