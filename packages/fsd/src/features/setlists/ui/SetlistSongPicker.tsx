'use client'

import type { Id } from '@looney/api/convex/dataModel'
import { buttonVariants } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import { CheckIcon } from '@phosphor-icons/react'
import { useDeferredValue, useState, type ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import {
    GenreHeading,
    searchByGenre,
    SongLabel,
    useSongs,
} from '../../../entities/song'
import { useAct } from '../../../shared/convex'
import type { AppLink } from '../../../shared/navigation'
import { PageHeader, Refusal, SearchField } from '../../../shared/ui'
import { songCount } from '../lib/song-count'
import { useSetlistActs, useSetlists } from '../model/setlists'
import { SetlistPending } from './SetlistPending'

/** Every song of the organization, to press into the setlist or out of it. */
export function SetlistSongPicker({
    setlistId,
    Link,
    missing,
}: {
    setlistId: string
    Link: AppLink
    /** Shown to a member who is not an admin, and for an unknown setlist. */
    missing: ReactNode
}) {
    const { organization, role } = useMembership()
    const setlists = useSetlists()
    const songs = useSongs(organization._id)
    const { setSong } = useSetlistActs()
    const { run, error } = useAct()
    const [search, setSearch] = useState('')
    const deferredSearch = useDeferredValue(search)
    const setlist = setlists?.find(({ _id }) => _id === setlistId)

    if (role !== 'admin' || (setlists && !setlist)) {
        return missing
    }

    if (!setlist || !songs) {
        return <SetlistPending />
    }

    const included = new Set<Id<'song'>>(setlist.songIds)
    const groups = searchByGenre(songs, deferredSearch)

    return (
        <section>
            <PageHeader
                title={setlist.title}
                actions={
                    <Link
                        href={`/${organization.slug}/setlists/${setlist._id}`}
                        className={buttonVariants({ variant: 'accent' })}
                    >
                        Done
                    </Link>
                }
            />
            <div className="sticky top-17 z-10 -mx-1 mb-4 flex flex-col gap-3 bg-background px-1 pt-1 pb-3">
                <div className="flex items-center gap-4">
                    <SearchField
                        label="Artist or title"
                        value={search}
                        onValueChange={setSearch}
                    />
                    <Text
                        variant="support"
                        strong
                        numeric
                        aria-live="polite"
                        className="shrink-0"
                    >
                        {songCount(setlist.songIds.length)}
                    </Text>
                </div>
                <Refusal error={error} />
            </div>
            <div className="surface-paper border-2 border-black bg-white shadow-brutal">
                {groups.length === 0 && (
                    <Text
                        variant="support"
                        strong
                        className="px-4 py-6 break-words"
                    >
                        No song matches “{deferredSearch.trim()}”
                    </Text>
                )}
                {groups.map(({ genre, songs: members }) => (
                    <section key={genre} className="group/genre">
                        <GenreHeading genre={genre} count={members.length} />
                        <ul className="divide-y divide-black/15">
                            {members.map((song) => {
                                const isIncluded = included.has(song._id)

                                return (
                                    <li key={song._id}>
                                        <button
                                            type="button"
                                            role="checkbox"
                                            aria-checked={isIncluded}
                                            className="flex min-h-15 w-full touch-manipulation items-center gap-4 px-4 py-2 text-left outline-none hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-yellow-300"
                                            onClick={() =>
                                                run(() =>
                                                    setSong({
                                                        organizationId:
                                                            organization._id,
                                                        setlistId: setlist._id,
                                                        songId: song._id,
                                                        isIncluded: !isIncluded,
                                                    })
                                                )
                                            }
                                        >
                                            <span
                                                aria-hidden
                                                className={cn(
                                                    'flex size-6 shrink-0 items-center justify-center border-2 border-black',
                                                    isIncluded && 'bg-accent'
                                                )}
                                            >
                                                {isIncluded && (
                                                    <CheckIcon
                                                        weight="bold"
                                                        className="size-4"
                                                    />
                                                )}
                                            </span>
                                            <SongLabel
                                                song={song}
                                                search={deferredSearch}
                                            />
                                        </button>
                                    </li>
                                )
                            })}
                        </ul>
                    </section>
                ))}
            </div>
        </section>
    )
}
