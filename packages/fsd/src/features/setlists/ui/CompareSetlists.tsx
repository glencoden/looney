'use client'

import type { Id } from '@looney/api/convex/dataModel'
import { compareSetlists, compareSongs } from '@looney/domain/catalog'
import { Card } from '@looney/ui/components/card'
import { Text } from '@looney/ui/components/text'
import type { ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import { SongLabel, useSongs } from '../../../entities/song'
import type { AppLink } from '../../../shared/navigation'
import { BackLink, PageHeader } from '../../../shared/ui'
import { songCount } from '../lib/song-count'
import { useSetlists } from '../model/setlists'
import { SetlistPending } from './SetlistPending'

/** Asks for the second setlist first, then shows what the two do not share. */
export function CompareSetlists({
    setlistId,
    otherId,
    Link,
    missing,
}: {
    setlistId: string
    otherId?: string
    Link: AppLink
    /** Shown when either address names no setlist. */
    missing: ReactNode
}) {
    const { organization } = useMembership()
    const setlists = useSetlists()
    const songs = useSongs(organization._id)

    if (!setlists || !songs) {
        return <SetlistPending />
    }

    const first = setlists.find(({ _id }) => _id === setlistId)
    const second = setlists.find(({ _id }) => _id === otherId)

    if (!first || (otherId !== undefined && !second)) {
        return missing
    }

    const detail = `/${organization.slug}/setlists/${first._id}`

    if (!second) {
        return (
            <>
                <BackLink href={detail} label={first.title} Link={Link} />
                <PageHeader title="Compare with" />
                <Card className="py-0">
                    <ul className="divide-y divide-black/15">
                        {setlists
                            .filter((setlist) => setlist !== first)
                            .map(({ _id, title, songIds }) => (
                                <li key={_id}>
                                    <Link
                                        href={`${detail}/compare/${_id}`}
                                        className="flex min-h-15 items-center justify-between gap-4 px-4 py-2 outline-none hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-yellow-300"
                                    >
                                        <Text
                                            as="span"
                                            variant="support"
                                            strong
                                            className="min-w-0 break-words group-data-pending/link:animate-pulse"
                                        >
                                            {title}
                                        </Text>
                                        <Text
                                            as="span"
                                            variant="meta"
                                            className="shrink-0"
                                        >
                                            {songCount(songIds.length)}
                                        </Text>
                                    </Link>
                                </li>
                            ))}
                    </ul>
                </Card>
            </>
        )
    }

    const byId = new Map(songs.map((song) => [song._id, song]))
    const resolve = (ids: Id<'song'>[]) =>
        ids.flatMap((id) => byId.get(id) ?? []).sort(compareSongs)
    const { onlyFirst, onlySecond, both } = compareSetlists(
        first.songIds,
        second.songIds
    )
    const parts = [
        { key: 'first', title: `Only in ${first.title}`, ids: onlyFirst },
        { key: 'second', title: `Only in ${second.title}`, ids: onlySecond },
        { key: 'both', title: 'In both', ids: both },
    ]

    return (
        <>
            <BackLink
                href={`${detail}/compare`}
                label="Choose another"
                Link={Link}
            />
            <PageHeader title={`${first.title} and ${second.title}`} />
            <div className="grid items-start gap-6 md:grid-cols-2">
                {parts.map(({ key, title, ids }) => (
                    <section
                        key={key}
                        className={key === 'both' ? 'md:col-span-2' : undefined}
                    >
                        <div className="mb-3 flex items-baseline justify-between gap-3">
                            <Text
                                variant="heading"
                                className="min-w-0 break-words"
                            >
                                {title}
                            </Text>
                            <Text variant="support" strong numeric>
                                {ids.length}
                            </Text>
                        </div>
                        {ids.length > 0 && (
                            <Card className="py-0">
                                <ul className="divide-y divide-black/15">
                                    {resolve(ids).map((song) => (
                                        <li
                                            key={song._id}
                                            className="px-4 py-2"
                                        >
                                            <SongLabel song={song} />
                                        </li>
                                    ))}
                                </ul>
                            </Card>
                        )}
                    </section>
                ))}
            </div>
        </>
    )
}
