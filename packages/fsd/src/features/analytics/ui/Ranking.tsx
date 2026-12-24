import { signUpsIn, type LipTally } from '@looney/domain/analytics'
import { compareSongs } from '@looney/domain/catalog'
import { Button } from '@looney/ui/components/button'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@looney/ui/components/select'
import { Tabs, TabsList, TabsTrigger } from '@looney/ui/components/tabs'
import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import {
    ArrowDownIcon,
    ArrowUpIcon,
    ArrowsOutLineHorizontalIcon,
    CheckIcon,
} from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import { SongLabel } from '../../../entities/song'
import type { AppLink } from '../../../shared/navigation'
import { EmptyState } from '../../../shared/ui'
import { countLabel, percentLabel } from '../lib/figures'
import { MEASURE, rankBy, tallyByGenre } from '../lib/ranking'
import {
    RANK_MEASURES,
    type AnalyticsView,
    type RankedList,
    type RankMeasure,
} from '../lib/view'
import type { Overview } from '../model/analytics'
import { CalledBar } from './CalledBar'
import { CALLED_LEGEND, Legend } from './Legend'

const LIST_LABEL: Record<RankedList, string> = {
    songs: 'Songs',
    genres: 'Genres',
    unrequested: 'Never requested',
}

const MEASURE_LABEL: Record<RankMeasure, string> = {
    'sign-ups': 'Sign-ups',
    called: 'Called',
    ratio: 'Share called',
    'not-called': 'Not called',
}

const measureText = (measure: RankMeasure, lips: LipTally) => {
    const value = MEASURE[measure](lips)

    return measure === 'ratio' ? percentLabel(value) : countLabel(value ?? 0)
}

const BEGINNING = 20

type Change = (change: Partial<AnalyticsView>) => void

export function Ranking({
    overview,
    view,
    onChange,
    Link,
}: {
    overview: Overview
    view: AnalyticsView
    onChange: Change
    Link: AppLink
}) {
    const { organization } = useMembership()
    const songHref = (songId: string) => `/${organization.slug}/songs/${songId}`
    const { list } = view

    return (
        <section className="flex min-w-0 flex-col gap-4">
            <Tabs
                value={list}
                onValueChange={(next: RankedList) =>
                    onChange({ list: next, isWhole: false })
                }
            >
                <TabsList className="max-sm:w-full">
                    {Object.entries(LIST_LABEL).map(([value, label]) => (
                        <TabsTrigger
                            key={value}
                            value={value}
                            className="max-sm:px-2"
                        >
                            {label}
                        </TabsTrigger>
                    ))}
                </TabsList>
            </Tabs>
            {list === 'songs' && (
                <Ranked
                    entries={overview.songs.map((song) => ({
                        key: song._id,
                        lips: song.lips,
                        href: song.isArchived ? null : songHref(song._id),
                        label: <SongLabel song={song} />,
                    }))}
                    view={view}
                    onChange={onChange}
                    Link={Link}
                />
            )}
            {list === 'genres' && (
                <Ranked
                    entries={tallyByGenre(overview.songs).map(
                        ({ genre, songs, lips }) => ({
                            key: genre,
                            lips,
                            href: null,
                            label: (
                                <span className="flex flex-wrap items-baseline gap-x-2">
                                    <Text as="span" variant="support" strong>
                                        {genre}
                                    </Text>
                                    <Text as="span" variant="meta" muted>
                                        {songs === 1
                                            ? '1 song'
                                            : `${songs} songs`}
                                    </Text>
                                </span>
                            ),
                        })
                    )}
                    view={view}
                    onChange={onChange}
                    Link={Link}
                />
            )}
            {list === 'unrequested' && (
                <Unrequested
                    overview={overview}
                    songHref={songHref}
                    Link={Link}
                />
            )}
        </section>
    )
}

type RankedEntry = {
    key: string
    lips: LipTally
    /** Null for what has no screen of its own. */
    href: string | null
    label: ReactNode
}

function Ranked({
    entries,
    view: { sort, isAscending, isRelative, isWhole },
    onChange,
    Link,
}: {
    entries: RankedEntry[]
    view: AnalyticsView
    onChange: Change
    Link: AppLink
}) {
    const ranked = rankBy(entries, sort, isAscending)
    const shown = isWhole ? ranked : ranked.slice(0, BEGINNING)
    const most = Math.max(...entries.map(({ lips }) => signUpsIn(lips)))
    const columns = 'sm:grid-cols-[1.75rem_minmax(0,1fr)_repeat(4,4rem)]'

    return (
        <>
            <div className="paper-sheet">
                <div className="flex flex-wrap items-center gap-3 border-b-2 border-black p-3 sm:px-4">
                    <Select
                        items={RANK_MEASURES.map((value) => ({
                            value,
                            label: MEASURE_LABEL[value],
                        }))}
                        value={sort}
                        onValueChange={(next) =>
                            next && onChange({ sort: next, isAscending: false })
                        }
                    >
                        <SelectTrigger
                            aria-label="Sort by"
                            className="min-w-36 flex-1 sm:flex-none"
                        >
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent alignItemWithTrigger={false}>
                            {RANK_MEASURES.map((value) => (
                                <SelectItem key={value} value={value}>
                                    {MEASURE_LABEL[value]}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Button
                        variant="outline"
                        size="icon"
                        aria-label={
                            isAscending ? 'Lowest first' : 'Highest first'
                        }
                        onClick={() => onChange({ isAscending: !isAscending })}
                    >
                        {isAscending ? (
                            <ArrowUpIcon weight="bold" />
                        ) : (
                            <ArrowDownIcon weight="bold" />
                        )}
                    </Button>
                    <Button
                        variant={isRelative ? 'accent' : 'outline'}
                        size="icon"
                        aria-label="Bars of equal width"
                        aria-pressed={isRelative}
                        onClick={() => onChange({ isRelative: !isRelative })}
                    >
                        <ArrowsOutLineHorizontalIcon weight="bold" />
                    </Button>
                    <div className="max-sm:w-full sm:ml-auto">
                        <Legend entries={CALLED_LEGEND} />
                    </div>
                </div>
                <div
                    aria-hidden
                    className={cn(
                        'hidden items-end gap-x-3 border-b border-black/15 px-4 py-2 sm:grid',
                        columns
                    )}
                >
                    {RANK_MEASURES.map((measure, index) => (
                        <Text
                            key={measure}
                            as="span"
                            variant="meta"
                            muted={measure !== sort}
                            className={cn(
                                'text-right',
                                index === 0 && 'col-start-3'
                            )}
                        >
                            {MEASURE_LABEL[measure]}
                        </Text>
                    ))}
                </div>
                <ol className="divide-y divide-black/15">
                    {shown.map(({ key, lips, href, label }, index) => {
                        const className = cn(
                            'grid grid-cols-[1.75rem_minmax(0,1fr)_2.5rem] items-center gap-x-3 px-3 py-2.5 sm:px-4',
                            columns
                        )
                        const content = (
                            <>
                                <Text as="span" variant="support" muted numeric>
                                    {index + 1}
                                </Text>
                                <span className="flex min-w-0 flex-col gap-1.5 group-data-pending/link:animate-pulse">
                                    {label}
                                    <CalledBar
                                        lips={lips}
                                        longest={
                                            isRelative ? signUpsIn(lips) : most
                                        }
                                    />
                                </span>
                                {RANK_MEASURES.map((measure) => (
                                    <Text
                                        key={measure}
                                        as="span"
                                        variant="support"
                                        strong={measure === sort}
                                        muted={measure !== sort}
                                        numeric
                                        className={cn(
                                            'text-right',
                                            measure !== sort && 'max-sm:sr-only'
                                        )}
                                    >
                                        <span className="sr-only">
                                            {MEASURE_LABEL[measure]}{' '}
                                        </span>
                                        {measureText(measure, lips)}
                                    </Text>
                                ))}
                            </>
                        )

                        return (
                            <li key={key} className="relative">
                                {href ? (
                                    <Link
                                        href={href}
                                        className={cn(
                                            className,
                                            'pressable-row'
                                        )}
                                    >
                                        {content}
                                    </Link>
                                ) : (
                                    <div className={className}>{content}</div>
                                )}
                            </li>
                        )
                    })}
                </ol>
            </div>
            {shown.length < ranked.length && (
                <Button
                    variant="outline"
                    className="self-start"
                    onClick={() => onChange({ isWhole: true })}
                >
                    Show all {ranked.length}
                </Button>
            )}
        </>
    )
}

function Unrequested({
    overview: { unrequested, setlistCount },
    songHref,
    Link,
}: {
    overview: Overview
    songHref: (songId: string) => string
    Link: AppLink
}) {
    if (unrequested.length === 0) {
        return (
            <EmptyState
                icon={CheckIcon}
                line={
                    setlistCount === 0
                        ? 'No setlist is known for these sessions'
                        : 'Every song was requested'
                }
            />
        )
    }

    return (
        <ul className="divide-y divide-black/15 paper-sheet">
            {[...unrequested].sort(compareSongs).map((song) => (
                <li key={song._id}>
                    <Link
                        href={songHref(song._id)}
                        className="flex min-h-15 pressable-row flex-col justify-center gap-x-6 gap-y-1 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                        <span className="group-data-pending/link:animate-pulse">
                            <SongLabel song={song} />
                        </span>
                        <Text
                            as="span"
                            variant="meta"
                            muted
                            className="break-words sm:max-w-1/2 sm:text-right"
                        >
                            {song.setlists.join(' · ')}
                        </Text>
                    </Link>
                </li>
            ))}
        </ul>
    )
}
