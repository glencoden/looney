import { cn } from '@looney/ui/lib/utils'
import { GLYPH_HEIGHT, LETTERING, LETTERING_LINES } from '../model/lettering'

const symbolId = (index: number) => `glyph-${index}`

/** The outlines, once per page. Every `GlyphShape` draws one of them. */
export function LetteringSymbols() {
    return (
        <svg aria-hidden className="absolute size-0">
            <defs>
                {LETTERING.map(({ width, path }, index) => (
                    <symbol
                        key={index}
                        id={symbolId(index)}
                        viewBox={`0 0 ${width} ${GLYPH_HEIGHT}`}
                    >
                        <path d={path} />
                    </symbol>
                ))}
            </defs>
        </svg>
    )
}

/** One character, as tall as the text around it. */
export function GlyphShape({
    index,
    className,
}: {
    /** Its place in the lettering. */
    index: number
    className?: string
}) {
    const { width } = LETTERING[index]!

    return (
        <svg
            aria-hidden
            fill="currentColor"
            className={cn('h-[1em] w-auto shrink-0', className)}
            style={{ aspectRatio: `${width} / ${GLYPH_HEIGHT}` }}
        >
            <use href={`#${symbolId(index)}`} />
        </svg>
    )
}

/** The lettering in its two lines, sized by the font size it stands in. */
export function Lettering({ className }: { className?: string }) {
    let index = 0

    return (
        <div
            aria-hidden
            className={cn('flex flex-col leading-none', className)}
        >
            {LETTERING_LINES.map((line, row) => (
                <div key={row} className="flex">
                    {line.map(() => {
                        const at = index++

                        return <GlyphShape key={at} index={at} />
                    })}
                </div>
            ))}
        </div>
    )
}
