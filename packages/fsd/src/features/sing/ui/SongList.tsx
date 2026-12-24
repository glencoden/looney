import { isUnknownGenre } from '@looney/domain/catalog'
import { classes } from '../lib/classes'
import {
    MagnifyingGlassIcon,
    MicrophoneStageFillIcon,
    QrCodeIcon,
    StarIcon,
    XIcon,
} from './icons'
import {
    useDeferredValue,
    useRef,
    useState,
    type ReactNode,
    type UIEvent,
} from 'react'
import { Highlight } from '../../../shared/ui'
import { searchSongs } from '../lib/song-search'
import { useTexts } from '../model/dictionary'
import type { Song } from '../model/guest-session'

const SECTION = 'data-genre'

/**
 * The songs to choose from, by genre. The genres stand along the top and
 * follow the scrolling; the search lies at the foot, where the thumb is.
 */
export function SongList({
    songs,
    ownSongIds,
    top,
    onChoose,
    onShare,
}: {
    songs: Song[]
    /** The songs the guest has an open lip of. */
    ownSongIds: ReadonlySet<string>
    /** Scrolls away above the genres. */
    top: ReactNode
    onChoose: (song: Song) => void
    /** Absent where there is nothing to share. */
    onShare?: () => void
}) {
    const texts = useTexts()
    const [search, setSearch] = useState('')
    const sought = useDeferredValue(search)
    const groups = searchSongs(songs, sought)
    const scroller = useRef<HTMLDivElement>(null)
    const bar = useRef<HTMLDivElement>(null)
    const [genreInView, setGenreInView] = useState<string | null>(null)
    const current = groups.some(({ genre }) => genre === genreInView)
        ? genreInView
        : (groups[0]?.genre ?? null)

    const nameOf = (genre: string) =>
        isUnknownGenre(genre) ? texts.otherSongs : genre

    function sectionsOf(list: HTMLElement) {
        return [...list.querySelectorAll<HTMLElement>(`[${SECTION}]`)]
    }

    function follow({ currentTarget: list }: UIEvent<HTMLDivElement>) {
        const line = list.scrollTop + (bar.current?.offsetHeight ?? 0) + 24
        const passed = sectionsOf(list).filter(
            (section) => section.offsetTop <= line
        )
        const genre = passed.at(-1)?.getAttribute(SECTION) ?? null

        if (genre !== genreInView) {
            setGenreInView(genre)
            showChip(genre)
        }
    }

    // Not `scrollIntoView`, which would also stop the list's own momentum.
    function showChip(genre: string | null) {
        const chip = bar.current?.querySelector<HTMLElement>(
            `[data-chip="${CSS.escape(genre ?? '')}"]`
        )
        const chips = chip?.parentElement

        if (chip && chips) {
            chips.scrollLeft =
                chip.offsetLeft - (chips.clientWidth - chip.offsetWidth) / 2
        }
    }

    function jumpTo(genre: string) {
        const list = scroller.current
        const section =
            list &&
            sectionsOf(list).find(
                (candidate) => candidate.getAttribute(SECTION) === genre
            )

        if (list && section) {
            list.scrollTop =
                section.offsetTop - (bar.current?.offsetHeight ?? 0)
            setGenreInView(genre)
        }
    }

    function seek(value: string) {
        setSearch(value)

        if (scroller.current) {
            scroller.current.scrollTop = 0
        }
    }

    return (
        <div className="flex h-full flex-col">
            <div
                ref={scroller}
                onScroll={follow}
                className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain"
            >
                {top}
                <div
                    ref={bar}
                    className="sticky top-0 z-10 flex items-center border-b-2 border-black bg-background"
                >
                    <div
                        role="toolbar"
                        aria-label={texts.genres}
                        className="flex min-w-0 flex-1 gap-2 overflow-x-auto overscroll-contain py-3 pr-3 pl-4 [scrollbar-width:none]"
                    >
                        {groups.map(({ genre }) => (
                            <button
                                key={genre}
                                type="button"
                                data-chip={genre}
                                aria-pressed={genre === current}
                                onClick={() => jumpTo(genre)}
                                className="relative h-10 shrink-0 touch-manipulation border-2 border-black bg-white px-3.5 text-sm font-bold whitespace-nowrap text-black shadow-brutal-sm outline-none after:absolute after:-inset-x-1 after:-inset-y-1.5 focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-accent pressed:translate-0.5 pressed:bg-yellow-200 pressed:shadow-none"
                            >
                                {nameOf(genre)}
                            </button>
                        ))}
                    </div>
                    {onShare && (
                        // A plate of the stage, under which the genres end.
                        <div className="relative flex shrink-0 items-center self-stretch bg-background pr-4 pl-2 shadow-[-0.5rem_0_0.5rem_var(--background)]">
                            <button
                                type="button"
                                aria-label={texts.share.open}
                                onClick={onShare}
                                className="relative flex size-10 touch-manipulation items-center justify-center border-2 border-black bg-blue-800 text-white shadow-brutal-sm outline-none after:absolute after:-inset-1.5 focus-visible:ring-2 focus-visible:ring-ring pressed:translate-0.5 pressed:bg-blue-600 pressed:shadow-none"
                            >
                                <QrCodeIcon className="size-6" />
                            </button>
                        </div>
                    )}
                </div>
                {groups.length === 0 && (
                    <p className="px-4 py-10 text-center text-lg font-bold break-words">
                        {sought.trim() === ''
                            ? texts.noSongs
                            : texts.noMatch(sought.trim())}
                    </p>
                )}
                <div className="flex flex-col gap-5 px-4 pt-3 pb-8">
                    {groups.map(({ genre, songs: members }) => (
                        <section key={genre} {...{ [SECTION]: genre }}>
                            <h2 className="mb-2 flex items-baseline justify-between gap-3">
                                <span className="min-w-0 truncate font-display text-2xl leading-normal">
                                    {nameOf(genre)}
                                </span>
                                <span className="text-sm font-bold tabular-nums">
                                    {members.length}
                                </span>
                            </h2>
                            <ul className="divide-y divide-black/15 paper-sheet">
                                {members.map((song) => (
                                    <li key={song._id}>
                                        <SongRow
                                            song={song}
                                            search={sought}
                                            isOwn={ownSongIds.has(song._id)}
                                            onChoose={onChoose}
                                        />
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>
            </div>
            <div
                role="search"
                className="relative border-t-2 border-black bg-pink-700 px-3 py-2"
            >
                <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-7 size-5 -translate-y-1/2 text-black" />
                <input
                    type="search"
                    enterKeyHint="search"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-label={texts.search}
                    placeholder={texts.search}
                    value={search}
                    onChange={(event) => seek(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                            event.currentTarget.blur()
                        }
                    }}
                    className="h-12 w-full appearance-none rounded-none border-2 border-black bg-white pr-12 pl-12 text-base font-medium text-black shadow-brutal-sm outline-none placeholder:text-black/50 focus:ring-2 focus:ring-ring [&::-webkit-search-cancel-button]:hidden"
                />
                {search !== '' && (
                    <button
                        type="button"
                        aria-label={texts.clearSearch}
                        onClick={() => seek('')}
                        className="absolute top-2 right-3 flex size-12 touch-manipulation items-center justify-center text-black outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset pressed:bg-black/15"
                    >
                        <XIcon className="size-5" />
                    </button>
                )}
            </div>
        </div>
    )
}

function SongRow({
    song,
    search,
    isOwn,
    onChoose,
}: {
    song: Song
    search: string
    isOwn: boolean
    onChoose: (song: Song) => void
}) {
    const texts = useTexts()

    return (
        <button
            type="button"
            onClick={() => onChoose(song)}
            className={classes(
                'flex h-16 w-full touch-manipulation items-center gap-3 px-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-pink-600 focus-visible:ring-inset pressed:bg-yellow-300',
                isOwn && 'bg-pink-100'
            )}
        >
            <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.8125rem] leading-4 font-medium text-black/65">
                    <Highlight text={song.artist} search={search} />
                </span>
                <span className="block truncate text-[1.0625rem] leading-6 font-bold">
                    <Highlight text={song.title} search={search} />
                </span>
            </span>
            {isOwn ? (
                <MicrophoneStageFillIcon
                    label={texts.yours}
                    className="size-6 shrink-0 text-pink-600"
                />
            ) : (
                song.isFavorite && (
                    <StarIcon
                        label={texts.favorite}
                        className="size-5 shrink-0 text-yellow-500"
                    />
                )
            )}
        </button>
    )
}

/** The list before its songs are known. */
export function SongListPending() {
    return (
        <div aria-busy className="flex h-full flex-col">
            <div className="min-h-0 flex-1 overflow-clip">
                <div className="h-16 border-b-2 border-black" />
                <div className="px-4 pt-5">
                    <div className="mb-2 h-9 w-28 animate-pulse bg-white/25" />
                    <ul className="divide-y divide-black/15 paper-sheet">
                        {Array.from({ length: 9 }, (_, index) => (
                            <li
                                key={index}
                                className="flex h-16 flex-col justify-center gap-2 px-4"
                            >
                                <span className="h-2.5 w-24 animate-pulse bg-black/10" />
                                <span className="h-3.5 w-44 animate-pulse bg-black/15" />
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
            <div className="border-t-2 border-black bg-pink-700 px-3 py-2">
                <div className="h-12 border-2 border-black bg-white shadow-brutal-sm" />
            </div>
        </div>
    )
}
