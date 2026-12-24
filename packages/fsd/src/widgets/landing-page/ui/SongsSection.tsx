import { groupByGenre, isUnknownGenre } from '@looney/domain/catalog'
import { fill, type LandingCopy, type PublicSong } from '../model/content'
import { SectionHeading } from './SectionHeading'

const SUMMARY_COLORS = ['bg-yellow-400', 'bg-blue-300', 'bg-lemon', 'bg-white']

// Every genre is open in the page as sent, for whoever reads it without a
// screen. A phone folds all but the first before it paints them.
const FOLD_ON_PHONES = `if(matchMedia('(max-width:63.99rem)').matches)for(const d of document.querySelectorAll('#songs details:not(:first-of-type)'))d.open=false`

export function SongsSection({
    copy: { songs: copy },
    songs,
}: {
    copy: LandingCopy
    songs: PublicSong[]
}) {
    const genres = groupByGenre(songs)

    return (
        <section
            id="songs"
            aria-labelledby="songs-heading"
            className="seam pb-seam flex min-h-svh flex-col justify-center overflow-x-clip bg-pink-600 pt-28 px-main text-black lg:pt-44"
        >
            <div
                aria-hidden
                className="halftone absolute inset-0 text-pink-700 [--halftone-to:to_top_right]"
            />
            <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-8 lg:gap-12">
                <div className="flex items-center justify-between gap-4">
                    <SectionHeading
                        id="songs-heading"
                        className="bg-white text-black"
                    >
                        {copy.heading}
                    </SectionHeading>
                    {songs.length > 0 && (
                        <p className="starburst flex size-28 shrink-0 rotate-12 items-center justify-center bg-lemon p-5 text-center text-sm leading-tight font-black uppercase lg:size-40 lg:text-xl">
                            {fill(copy.count, { count: songs.length })}
                        </p>
                    )}
                </div>

                {genres.length === 0 && (
                    <p className="font-display text-3xl leading-snug lg:text-5xl">
                        {copy.empty}
                    </p>
                )}

                <div className="flex flex-col gap-6 lg:gap-8">
                    {genres.map(({ genre, songs: members }, index) => (
                        <details
                            key={genre}
                            open
                            suppressHydrationWarning
                            className="group border-4 border-black bg-white shadow-brutal-lg"
                        >
                            <summary
                                className={`flex min-h-14 cursor-pointer touch-manipulation list-none items-center justify-between gap-3 px-4 py-2 outline-none group-open:border-b-4 group-open:border-black focus-visible:ring-4 focus-visible:ring-blue-800 focus-visible:ring-inset pressed:brightness-90 [&::-webkit-details-marker]:hidden ${SUMMARY_COLORS[index % SUMMARY_COLORS.length]}`}
                            >
                                <h3 className="min-w-0 text-lg leading-tight font-black break-words uppercase lg:text-xl">
                                    {isUnknownGenre(genre)
                                        ? copy.unknownGenre
                                        : genre}
                                </h3>
                                <span className="flex shrink-0 items-center gap-3 text-sm font-semibold tabular-nums">
                                    {members.length}
                                    <svg
                                        viewBox="0 0 24 24"
                                        aria-hidden
                                        className="size-5 fill-none stroke-current stroke-[3] transition-transform group-open:rotate-180"
                                    >
                                        <path d="m4 9 8 8 8-8" />
                                    </svg>
                                </span>
                            </summary>
                            <ul className="gap-0 [column-rule:2px_solid_#000] md:columns-2 xl:columns-3">
                                {members.map(({ artist, title }) => (
                                    <li
                                        key={`${artist} ${title}`}
                                        className="grid break-inside-avoid grid-cols-[2fr_3fr] items-baseline gap-x-3 border-b border-black/15 px-4 py-2"
                                    >
                                        <span className="font-display leading-snug break-words text-pink-700">
                                            {artist}
                                        </span>
                                        <span className="text-sm leading-snug font-semibold break-words lg:text-base">
                                            {title}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </details>
                    ))}
                </div>
                <script dangerouslySetInnerHTML={{ __html: FOLD_ON_PHONES }} />
            </div>
        </section>
    )
}
