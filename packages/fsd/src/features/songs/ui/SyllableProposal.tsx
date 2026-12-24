import { Button } from '@looney/ui/components/button'
import type { ReactNode } from 'react'
import { cn } from '@looney/ui/lib/utils'
import { LyricsBar } from './LyricsBar'

/** The lyrics as the model would split them, with the words it changed marked. */
export function SyllableProposal({
    current,
    proposed,
    onAccept,
    onDiscard,
    stepCount,
}: {
    current: string
    proposed: string
    onAccept: () => void
    onDiscard: () => void
    stepCount: ReactNode
}) {
    // Keeps the white space as entries of its own. Splitting a word adds none,
    // so both texts have the same entries.
    const before = current.split(/(\s+)/)
    const after = proposed.split(/(\s+)/)

    return (
        <>
            <LyricsBar>
                <div className="flex flex-wrap gap-3">
                    <Button type="button" variant="accent" onClick={onAccept}>
                        Accept syllables
                    </Button>
                    <Button type="button" variant="outline" onClick={onDiscard}>
                        Discard
                    </Button>
                </div>
                {stepCount}
            </LyricsBar>
            <p className="text-base leading-relaxed font-medium break-words whitespace-pre-wrap">
                {after.map((part, index) => (
                    <span
                        key={index}
                        className={cn(
                            part !== before[index] &&
                                'bg-accent text-accent-foreground'
                        )}
                    >
                        {part}
                    </span>
                ))}
            </p>
        </>
    )
}
