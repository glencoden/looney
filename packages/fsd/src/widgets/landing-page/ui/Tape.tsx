import { cn } from '@looney/ui/lib/utils'
import { Fragment } from 'react'
import { GlyphShape } from './Lettering'

const REPEATS = 6
/** The heart's place in the lettering. */
const HEART = 3

/**
 * A band of words pulled across the seam of two sections. It says nothing the
 * page does not say elsewhere, so it is hidden from whoever does not see it.
 */
export function Tape({
    words,
    className,
}: {
    words: string[]
    className?: string
}) {
    const run = (
        <span className="flex shrink-0 items-center">
            {Array.from({ length: REPEATS }, (_, repeat) => (
                <Fragment key={repeat}>
                    {words.map((word) => (
                        <Fragment key={word}>
                            <span className="px-4 lg:px-6">{word}</span>
                            <GlyphShape index={HEART} />
                        </Fragment>
                    ))}
                </Fragment>
            ))}
        </span>
    )

    return (
        <div
            aria-hidden
            className={cn(
                'relative z-10 -mx-[3vw] -my-5 flex w-[106vw] -rotate-[1.5deg] overflow-hidden border-y-4 border-black py-2 text-lg font-black whitespace-nowrap uppercase select-none lg:-my-7 lg:py-3 lg:text-2xl',
                className
            )}
        >
            <div className="motion-safe:animate-tape flex">
                {run}
                {run}
            </div>
        </div>
    )
}
