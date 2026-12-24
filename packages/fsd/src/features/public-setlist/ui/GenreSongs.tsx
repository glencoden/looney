import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import { StarIcon } from '@phosphor-icons/react/dist/ssr'
import type { PublicSetlistContent, PublicSong } from '../model/content'

const HEADING_COLORS = ['bg-yellow-400', 'bg-pink-500', 'bg-blue-300']

/** Genres share a row while their songs fit a narrow sheet; the last one of a row fills it. */
function sheetWidth(songCount: number) {
    if (songCount <= 8) {
        return 'md:basis-[40%] lg:basis-[30%]'
    }

    return songCount <= 16 ? 'lg:basis-[55%]' : ''
}

/** A sheet of paper on the screen. In print its songs flow through the page's columns. */
export function GenreSongs({
    id,
    index,
    genre: { name, songs },
}: {
    id: string
    index: number
    genre: PublicSetlistContent['genres'][number]
}) {
    return (
        <section
            id={id}
            className={cn(
                'surface-paper min-w-0 grow basis-full scroll-mt-4 border-2 border-black bg-white shadow-brutal print:mb-4 print:border-0 print:shadow-none',
                sheetWidth(songs.length),
                songs.length <= 8 && 'print:break-inside-avoid'
            )}
        >
            <div
                className={cn(
                    'flex items-baseline justify-between gap-3 border-b-2 border-black px-4 py-2 print:break-after-avoid print:bg-transparent print:px-0 print:pt-0 print:pb-0.5',
                    HEADING_COLORS[index % HEADING_COLORS.length]
                )}
            >
                <Text
                    variant="heading"
                    className="min-w-0 font-black break-words print:text-[11pt]"
                >
                    {name}
                </Text>
                <Text
                    variant="support"
                    as="span"
                    strong
                    numeric
                    className="print:hidden"
                >
                    {songs.length}
                </Text>
            </div>
            <ul className="columns-[16rem] gap-8 px-4 py-2 print:columns-auto print:p-0">
                {songs.map((song, position) => (
                    <SongRow
                        key={position}
                        song={song}
                        // Keeps a heading with two songs, and the last two together.
                        className={cn(
                            position === 0 && 'print:break-after-avoid',
                            position === songs.length - 1 &&
                                'print:break-before-avoid'
                        )}
                    />
                ))}
            </ul>
        </section>
    )
}

function SongRow({
    song: { artist, title, isFavorite },
    className,
}: {
    song: PublicSong
    className?: string
}) {
    return (
        <li
            className={cn(
                'flex break-inside-avoid items-center gap-3 border-b border-black/15 py-2 last:border-b-0 print:items-start print:gap-1 print:border-0 print:py-[0.8mm]',
                className
            )}
        >
            <span className="min-w-0 flex-1">
                <Text
                    as="span"
                    variant="meta"
                    className="block break-words opacity-75 print:text-[7.5pt] print:leading-tight print:opacity-100"
                >
                    {artist}
                </Text>
                <Text
                    as="span"
                    variant="support"
                    strong
                    className="block break-words print:text-[9pt] print:leading-tight"
                >
                    {title}
                </Text>
            </span>
            <span className="shrink-0 print:order-first print:w-[3.5mm]">
                {isFavorite && <FavoriteMark />}
            </span>
        </li>
    )
}

export function FavoriteMark({ isNamed = true }: { isNamed?: boolean }) {
    return (
        <span className="flex size-6 items-center justify-center border-2 border-black bg-accent text-black print:size-auto print:border-0 print:bg-transparent">
            <StarIcon
                weight="fill"
                className="size-3.5 print:size-[3mm]"
                {...(isNamed
                    ? { role: 'img', 'aria-label': 'Empfehlung' }
                    : { 'aria-hidden': true })}
            />
        </span>
    )
}
