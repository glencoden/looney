import { cn } from '@looney/ui/lib/utils'
import { PAUSE } from '@looney/domain/catalog'
import { useEffect, useRef, useState } from 'react'
import {
    timelineRows,
    type SongTimeline,
    type TimelineNote,
    type TimelineRow,
    type TimelineStep,
} from '../lib/song-timeline'
import { timeLabel } from '../lib/time-label'

export type Mark =
    { kind: 'note'; note: TimelineNote } | { kind: 'step'; step: TimelineStep }

/** Room for a sung syllable every quarter of a second. */
const PX_PER_SECOND = 110

/**
 * The song's time, wrapped into rows like a text, so that it can be read down
 * the page on a phone as on a desktop.
 */
export function Timeline({
    timeline,
    chosen,
    onChoose,
}: {
    timeline: SongTimeline
    chosen: Mark | null
    onChoose: (mark: Mark) => void
}) {
    const { ref, width } = useWidth()
    const rowMs = Math.max(2, Math.floor(width / PX_PER_SECOND)) * 1000

    return (
        <ol ref={ref} className="divide-y divide-black/15 pr-2 pl-14">
            {width > 0 &&
                timelineRows(timeline, rowMs).map((row) => (
                    <Row
                        key={row.from}
                        row={row}
                        rowMs={rowMs}
                        chosen={chosen}
                        onChoose={onChoose}
                    />
                ))}
        </ol>
    )
}

function Row({
    row: { from, notes, steps },
    rowMs,
    chosen,
    onChoose,
}: {
    row: TimelineRow
    rowMs: number
    chosen: Mark | null
    onChoose: (mark: Mark) => void
}) {
    const share = (ms: number) => `${(ms / rowMs) * 100}%`
    const chosenSeq =
        chosen?.kind === 'note' ? chosen.note.seq : chosen?.step.seq

    return (
        <li className="relative h-16">
            <span className="absolute top-2 -left-12 text-xs font-medium text-muted-foreground tabular-nums">
                {timeLabel(from)}
            </span>
            <div className="relative h-full">
                {notes.map((note) => (
                    <button
                        key={note.seq}
                        type="button"
                        aria-label={`Note at ${timeLabel(note.from, true)}`}
                        onClick={() => onChoose({ kind: 'note', note })}
                        onPointerEnter={() => onChoose({ kind: 'note', note })}
                        className="group/mark absolute top-0 h-7 min-w-2 outline-none"
                        style={{
                            left: share(note.from - from),
                            width: share(
                                Math.min(
                                    (note.until ?? note.from) - note.from,
                                    from + rowMs - note.from
                                )
                            ),
                        }}
                    >
                        <span
                            className={cn(
                                'absolute right-0.5 bottom-1 left-0 group-focus-visible/mark:ring-2 group-focus-visible/mark:ring-ring',
                                note.isTorn || note.isMismatch
                                    ? 'h-4 torn-note'
                                    : 'h-2.5 bg-blue-600',
                                note.seq === chosenSeq && 'ring-2 ring-black'
                            )}
                        />
                    </button>
                ))}
                {steps.map((step, index) => (
                    <button
                        key={step.seq}
                        type="button"
                        aria-label={`Step at ${timeLabel(step.at, true)}`}
                        onClick={() => onChoose({ kind: 'step', step })}
                        onPointerEnter={() => onChoose({ kind: 'step', step })}
                        className={cn(
                            'absolute top-8 h-7 min-w-1 overflow-hidden border-l-2 border-black pl-1 text-left text-xs leading-7 font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring',
                            step.cause !== 'note' && 'bg-yellow-300',
                            step.syllable === null && 'border-black/30',
                            step.seq === chosenSeq && 'bg-blue-100'
                        )}
                        style={{
                            left: share(step.at - from),
                            // As far as the next one leaves room.
                            maxWidth: share(
                                (steps[index + 1]?.at ?? from + rowMs) - step.at
                            ),
                        }}
                    >
                        {step.cause === 'reset' ? '↺ ' : step.isBack && '← '}
                        {step.syllable === '' ? PAUSE : (step.syllable ?? '×')}
                    </button>
                ))}
            </div>
        </li>
    )
}

function useWidth() {
    const ref = useRef<HTMLOListElement>(null)
    const [width, setWidth] = useState(0)

    useEffect(() => {
        const list = ref.current!
        const observer = new ResizeObserver(([entry]) =>
            setWidth(entry!.contentRect.width)
        )

        observer.observe(list)

        return () => observer.disconnect()
    }, [])

    return { ref, width }
}
