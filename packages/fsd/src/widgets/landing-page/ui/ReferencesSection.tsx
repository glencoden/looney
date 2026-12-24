import { cn } from '@looney/ui/lib/utils'
import type { LandingCopy, PublicReference } from '../model/content'
import { LETTERING } from '../model/lettering'
import { mixTiles } from '../model/tiles'
import { GlyphShape } from './Lettering'
import { SectionHeading } from './SectionHeading'

const DIRECTIONS = ['fly-down', 'fly-left', 'fly-up', 'fly-right']

const LOGO =
    'flex size-full items-center justify-center p-[14%] outline-none [&_img]:max-h-full [&_img]:w-full [&_img]:object-contain [&_img]:brightness-200 [&_img]:grayscale [&_img]:transition-[filter] hover:[&_img]:brightness-100 hover:[&_img]:grayscale-0'

/** The night side of town: black tiles with the logos, pink ones spelling the lettering. */
export function ReferencesSection({
    copy: { references: copy },
    references,
    cityHref,
}: {
    copy: LandingCopy
    references: PublicReference[]
    cityHref: string
}) {
    const tiles = mixTiles(references)
    let glyphs = 0

    return (
        <section
            id="references"
            aria-labelledby="references-heading"
            className="seam seam-fall pb-seam flex min-h-svh flex-col justify-center overflow-x-clip bg-blue-950 pt-28 px-main text-white lg:pt-44"
        >
            <img
                src={cityHref}
                alt=""
                loading="lazy"
                width={800}
                height={800}
                className="absolute right-0 bottom-0 h-[70vmin] w-auto opacity-15 blur-[3px]"
            />
            <div className="relative mx-auto flex w-full max-w-6xl flex-col items-start gap-8 lg:gap-12">
                <SectionHeading
                    id="references-heading"
                    className="border-pink-600 bg-black text-white shadow-[8px_8px_0_var(--color-pink-600)]"
                >
                    {copy.heading}
                </SectionHeading>

                {tiles.length === 0 && (
                    <p className="font-display text-3xl leading-snug text-pink-400 lg:text-5xl">
                        {copy.empty}
                    </p>
                )}

                <ul className="grid w-full grid-cols-4 gap-2 sm:gap-3 lg:grid-cols-8 lg:gap-4">
                    {tiles.map((tile, index) => {
                        const flight = cn(
                            'fly aspect-square',
                            DIRECTIONS[(index * 7) % DIRECTIONS.length]
                        )

                        if (tile.kind === 'glyph') {
                            const at = glyphs++ % LETTERING.length

                            return (
                                <li
                                    key={index}
                                    aria-hidden
                                    className={cn(
                                        flight,
                                        'flex items-center justify-center border-4 border-pink-900 bg-pink-600 text-[clamp(1.5rem,9vw,3.5rem)] text-pink-950'
                                    )}
                                >
                                    <GlyphShape index={at} />
                                </li>
                            )
                        }

                        const { name, url, logo } = tile.reference

                        return (
                            <li
                                key={index}
                                className={cn(
                                    flight,
                                    'border-2 border-white/25 bg-black'
                                )}
                            >
                                {url ? (
                                    <a
                                        href={url}
                                        rel="noopener"
                                        aria-label={name}
                                        className={cn(
                                            LOGO,
                                            'focus-visible:ring-4 focus-visible:ring-pink-500 active:bg-blue-900'
                                        )}
                                    >
                                        {logo}
                                    </a>
                                ) : (
                                    <div className={LOGO}>{logo}</div>
                                )}
                            </li>
                        )
                    })}
                </ul>
            </div>
        </section>
    )
}
