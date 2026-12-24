'use client'

import { buttonVariants } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import { MusicNotesIcon, PlusIcon } from '@phosphor-icons/react'
import { useDeferredValue, useState, type ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import {
    GenreHeading,
    searchByGenre,
    SongLabel,
    useSongs,
} from '../../../entities/song'
import { useLastChosen, type AppLink } from '../../../shared/navigation'
import {
    EmptyState,
    ListDetail,
    PageHeader,
    RowsPending,
    SearchField,
} from '../../../shared/ui'
import { FavoriteToggle } from './FavoriteToggle'

/** The list of songs, beside the screen of the one that is chosen. */
export function Songs({
    chosen,
    Link,
    children,
}: {
    /** The address below the list: a song's id, `new`, or null at the list. */
    chosen: string | null
    Link: AppLink
    children: ReactNode
}) {
    const { organization, role } = useMembership()
    const songs = useSongs(organization._id)
    const [search, setSearch] = useState('')
    const deferredSearch = useDeferredValue(search)
    const lastChosen = useLastChosen(chosen)
    const base = `/${organization.slug}/songs`
    const newSong = role === 'admin' && (
        <Link
            href={`${base}/new`}
            className={buttonVariants({ variant: 'accent' })}
        >
            <PlusIcon weight="bold" />
            New song
        </Link>
    )

    if (songs?.length === 0 && chosen === null) {
        return (
            <>
                <PageHeader title="Songs" />
                <EmptyState
                    icon={MusicNotesIcon}
                    line="No songs yet"
                    action={newSong}
                />
            </>
        )
    }

    const groups = songs && searchByGenre(songs, deferredSearch)

    return (
        <ListDetail
            isListShown={chosen === null}
            idle="Choose a song"
            header={
                <>
                    <PageHeader title="Songs" actions={newSong} />
                    <div className="mb-4 bg-background max-lg:sticky max-lg:top-17 max-lg:z-10 max-lg:-mx-1 max-lg:-mt-1 max-lg:mb-3 max-lg:px-1 max-lg:py-1">
                        <SearchField
                            label="Artist or title"
                            value={search}
                            onValueChange={setSearch}
                        />
                    </div>
                </>
            }
            list={
                groups ? (
                    groups.length > 0 ? (
                        groups.map(({ genre, songs: members }) => (
                            <section key={genre} className="group/genre">
                                <GenreHeading
                                    genre={genre}
                                    count={members.length}
                                />
                                <ul className="divide-y divide-black/15">
                                    {members.map((song) => (
                                        <li
                                            key={song._id}
                                            data-last-chosen={
                                                song._id === lastChosen ||
                                                undefined
                                            }
                                            data-chosen={
                                                song._id === chosen || undefined
                                            }
                                            className={cn(
                                                'group/row flex items-center pr-1',
                                                song._id === chosen &&
                                                    'bg-accent'
                                            )}
                                        >
                                            <Link
                                                href={`${base}/${song._id}`}
                                                aria-current={
                                                    song._id === chosen
                                                        ? 'page'
                                                        : undefined
                                                }
                                                className="flex min-h-15 min-w-0 flex-1 touch-manipulation items-center py-2 pl-4 outline-none hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-yellow-300"
                                            >
                                                <span className="min-w-0 group-data-pending/link:animate-pulse">
                                                    <SongLabel
                                                        song={song}
                                                        search={deferredSearch}
                                                    />
                                                </span>
                                            </Link>
                                            <FavoriteToggle
                                                song={song}
                                                onPaper
                                            />
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        ))
                    ) : (
                        <Text
                            variant="support"
                            strong
                            className="px-4 py-6 break-words"
                        >
                            No song matches “{deferredSearch.trim()}”
                        </Text>
                    )
                ) : (
                    <RowsPending />
                )
            }
        >
            {children}
        </ListDetail>
    )
}
