'use client'

import { api } from '@looney/api/convex'
import { buttonVariants } from '@looney/ui/components/button'
import {
    DropdownMenuItem,
    DropdownMenuLinkItem,
} from '@looney/ui/components/dropdown-menu'
import { Text } from '@looney/ui/components/text'
import {
    ArchiveIcon,
    ColumnsIcon,
    ListChecksIcon,
    MusicNotesIcon,
    PencilSimpleIcon,
} from '@phosphor-icons/react'
import { useMutation } from 'convex/react'
import { useState, type ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import { useSongs } from '../../../entities/song'
import { useRemoval } from '../../../shared/convex'
import type { AppLink } from '../../../shared/navigation'
import {
    BackLink,
    ConfirmDialog,
    EmptyState,
    RowMenu,
} from '../../../shared/ui'
import { songCount } from '../lib/song-count'
import { useSetlists, type Setlist } from '../model/setlists'
import { PublicPage } from './PublicPage'
import { RenameSetlist } from './RenameSetlist'
import { SetlistPending } from './SetlistPending'
import { SetlistSongs } from './SetlistSongs'
import { WebsiteSetlist } from './WebsiteSetlist'

export function SetlistDetail({
    setlistId,
    websiteUrl,
    Link,
    missing,
    onArchived,
}: {
    /** As the address carries it. */
    setlistId: string
    /** Origin of the public setlist pages. */
    websiteUrl: string
    Link: AppLink
    /** Shown for an address that names no setlist. */
    missing: ReactNode
    onArchived: () => void
}) {
    const { organization, role } = useMembership()
    const base = `/${organization.slug}/setlists`
    const setlists = useSetlists()
    const songs = useSongs(organization._id)
    const archive = useMutation(api.catalog.setlist.archive)
    const [dialog, setDialog] = useState<'rename' | 'archive' | null>(null)
    const { isRemoved, remove } = useRemoval(onArchived)
    const setlist = setlists?.find(({ _id }) => _id === setlistId)

    if (setlists && !setlist && !isRemoved) {
        return missing
    }

    if (!setlist || !songs) {
        return <SetlistPending />
    }

    const isAdmin = role === 'admin'
    const canCompare = setlists !== undefined && setlists.length > 1
    const byId = new Map(songs.map((song) => [song._id, song]))
    const entries = setlist.songIds.flatMap((id) => byId.get(id) ?? [])
    const chooseSongs = isAdmin && (
        <Link
            href={`${base}/${setlist._id}/songs`}
            className={buttonVariants({ variant: 'accent' })}
        >
            <ListChecksIcon weight="bold" />
            Choose songs
        </Link>
    )

    return (
        <article>
            <BackLink
                href={base}
                label="Setlists"
                Link={Link}
                className="lg:hidden"
            />
            <header className="mb-5 flex items-start gap-2">
                <div className="min-w-0 flex-1 pt-1">
                    <Text variant="title" className="break-words">
                        {setlist.title}
                    </Text>
                    <Text variant="support" strong className="mt-1">
                        {songCount(entries.length)}
                    </Text>
                </div>
                {(canCompare || isAdmin) && (
                    <RowMenu label={`Manage ${setlist.title}`}>
                        {canCompare && (
                            <DropdownMenuLinkItem
                                render={
                                    <Link
                                        href={`${base}/${setlist._id}/compare`}
                                    />
                                }
                            >
                                <ColumnsIcon weight="bold" />
                                Compare
                            </DropdownMenuLinkItem>
                        )}
                        {isAdmin && (
                            <>
                                <DropdownMenuItem
                                    onClick={() => setDialog('rename')}
                                >
                                    <PencilSimpleIcon weight="bold" />
                                    Rename
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    variant="destructive"
                                    onClick={() => setDialog('archive')}
                                >
                                    <ArchiveIcon weight="bold" />
                                    Archive
                                </DropdownMenuItem>
                            </>
                        )}
                    </RowMenu>
                )}
            </header>
            <div className="flex flex-col gap-5">
                <PublicPage setlist={setlist} websiteUrl={websiteUrl} />
                {isAdmin && (
                    <WebsiteSetlist
                        setlist={setlist}
                        replaced={setlists?.find(
                            ({ _id, isOnWebsite }) =>
                                isOnWebsite && _id !== setlist._id
                        )}
                    />
                )}
                {entries.length > 0 && chooseSongs && <div>{chooseSongs}</div>}
                <SetlistSongs
                    setlistId={setlist._id}
                    songs={entries}
                    empty={
                        <EmptyState
                            icon={MusicNotesIcon}
                            line="No songs in this setlist"
                            action={chooseSongs}
                        />
                    }
                />
            </div>
            <RenameSetlist
                setlist={setlist}
                open={dialog === 'rename'}
                onOpenChange={(open) => setDialog(open ? 'rename' : null)}
            />
            <ConfirmDialog
                open={dialog === 'archive'}
                onOpenChange={(open) => setDialog(open ? 'archive' : null)}
                title={`Archive ${setlist.title}?`}
                consequence={archiveConsequence(setlist)}
                confirmLabel="Archive"
                onConfirm={() =>
                    remove(() =>
                        archive({
                            organizationId: organization._id,
                            setlistId: setlist._id,
                        })
                    )
                }
            />
        </article>
    )
}

function archiveConsequence({ isPublic, isOnWebsite }: Setlist) {
    const lines = [
        isPublic && 'Its public page goes too.',
        isOnWebsite && 'The website will list no songs.',
    ].filter(Boolean)

    return lines.length > 0 ? lines.join(' ') : undefined
}
