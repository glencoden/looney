'use client'

import { api } from '@looney/api/convex'
import { stripBreaks } from '@looney/domain/catalog'
import { Badge } from '@looney/ui/components/badge'
import { buttonVariants } from '@looney/ui/components/button'
import { Card, CardContent } from '@looney/ui/components/card'
import { DropdownMenuItem } from '@looney/ui/components/dropdown-menu'
import { Text } from '@looney/ui/components/text'
import { ArchiveIcon, PencilSimpleIcon } from '@phosphor-icons/react'
import { useMutation } from 'convex/react'
import { useState, type ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import { useAuthenticatedQuery } from '../../../shared/convex'
import type { AppLink } from '../../../shared/navigation'
import { BackLink, ConfirmDialog, RowMenu } from '../../../shared/ui'
import { FavoriteToggle } from './FavoriteToggle'
import { SongPending } from './SongPending'

export function SongDetail({
    songId,
    Link,
    missing,
    onArchived,
}: {
    /** As the address carries it. */
    songId: string
    Link: AppLink
    /** Shown for an address that names no song. */
    missing: ReactNode
    onArchived: () => void
}) {
    const { organization, role } = useMembership()
    const organizationId = organization._id
    const base = `/${organization.slug}/songs`
    const song = useAuthenticatedQuery(api.catalog.song.get, {
        organizationId,
        songId,
    })
    const archive = useMutation(api.catalog.song.archive)
    const [isArchiving, setIsArchiving] = useState(false)
    const [isArchived, setIsArchived] = useState(false)

    if (song === null && !isArchived) {
        return missing
    }

    if (!song) {
        return <SongPending />
    }

    async function archiveSong(id: NonNullable<typeof song>['_id']) {
        setIsArchived(true)

        try {
            await archive({ organizationId, songId: id })
        } catch (error) {
            setIsArchived(false)
            throw error
        }

        onArchived()
    }

    return (
        <article>
            <BackLink
                href={base}
                label="Songs"
                Link={Link}
                className="lg:hidden"
            />
            <header className="mb-5">
                <div className="flex items-start gap-1">
                    <Text
                        variant="title"
                        className="min-w-0 flex-1 pt-1 break-words"
                    >
                        {song.title}
                    </Text>
                    <FavoriteToggle song={song} />
                    {role === 'admin' && (
                        <>
                            <Link
                                href={`${base}/${song._id}/edit`}
                                aria-label={`Edit ${song.title}`}
                                className={buttonVariants({
                                    variant: 'ghost',
                                    size: 'icon',
                                })}
                            >
                                <PencilSimpleIcon
                                    weight="bold"
                                    className="size-5 group-data-pending/link:animate-pulse"
                                />
                            </Link>
                            <RowMenu label={`Manage ${song.title}`}>
                                <DropdownMenuItem
                                    variant="destructive"
                                    onClick={() => setIsArchiving(true)}
                                >
                                    <ArchiveIcon weight="bold" />
                                    Archive
                                </DropdownMenuItem>
                            </RowMenu>
                        </>
                    )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
                    <Text strong className="min-w-0 break-words">
                        {song.artist}
                    </Text>
                    <Badge variant="secondary" className="max-w-full">
                        <span className="truncate">{song.genre}</span>
                    </Badge>
                </div>
            </header>
            <Card>
                <CardContent>
                    {song.lyrics ? (
                        <Text className="break-words whitespace-pre-wrap">
                            {stripBreaks(song.lyrics)}
                        </Text>
                    ) : (
                        <Text muted>No lyrics yet</Text>
                    )}
                </CardContent>
            </Card>
            <ConfirmDialog
                open={isArchiving}
                onOpenChange={setIsArchiving}
                title={`Archive ${song.title}?`}
                consequence="It also leaves every setlist."
                confirmLabel="Archive"
                onConfirm={() => archiveSong(song._id)}
            />
        </article>
    )
}
