import { Button } from '@looney/ui/components/button'
import { cn } from '@looney/ui/lib/utils'

/** The lyrics as the model would split them, with the words it changed marked. */
export function SyllableProposal({
    current,
    proposed,
    onAccept,
    onDiscard,
}: {
    current: string
    proposed: string
    onAccept: () => void
    onDiscard: () => void
}) {
    // Keeps the white space as entries of its own. Splitting a word adds none,
    // so both texts have the same entries.
    const before = current.split(/(\s+)/)
    const after = proposed.split(/(\s+)/)

    return (
        <>
            <div className="sticky top-17 z-10 -mx-(--card-spacing) flex flex-wrap gap-3 border-y-2 border-black bg-blue-100 px-4 py-3">
                <Button type="button" variant="accent" onClick={onAccept}>
                    Accept syllables
                </Button>
                <Button type="button" variant="outline" onClick={onDiscard}>
                    Discard
                </Button>
            </div>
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
