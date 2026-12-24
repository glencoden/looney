'use client'

import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import {
    compareGenres,
    SONG_ARTIST,
    SONG_LYRICS,
    SONG_TITLE,
} from '@looney/domain/catalog'
import { Button, buttonVariants } from '@looney/ui/components/button'
import { Card, CardContent } from '@looney/ui/components/card'
import { busy } from '@looney/ui/lib/busy'
import { useMutation } from 'convex/react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import { useSongs } from '../../../entities/song'
import { useAct, useAuthenticatedQuery } from '../../../shared/convex'
import type { AppLink } from '../../../shared/navigation'
import { PageHeader, Refusal, TextField } from '../../../shared/ui'
import { GenreField } from './GenreField'
import { LyricsEditor } from './LyricsEditor'
import { SongPending } from './SongPending'

type Fields = { artist: string; title: string; genre: string; lyrics: string }

type Shared = {
    Link: AppLink
    /** Shown to a member who is not an admin, and for an unknown song. */
    missing: ReactNode
    onSaved: (songId: string) => void
}

export function NewSong({ missing, ...props }: Shared) {
    const { role } = useMembership()

    return role === 'admin' ? (
        <SongForm
            heading="New song"
            initial={{ artist: '', title: '', genre: '', lyrics: '' }}
            {...props}
        />
    ) : (
        missing
    )
}

export function EditSong({
    songId,
    missing,
    ...props
}: Shared & { songId: string }) {
    const { organization, role } = useMembership()
    const song = useAuthenticatedQuery(api.catalog.song.get, {
        organizationId: organization._id,
        songId,
    })

    if (role !== 'admin' || song === null) {
        return missing
    }

    // Takes the song as it was on opening: a later change elsewhere does not
    // overwrite what is being typed.
    return song ? (
        <SongForm
            key={song._id}
            heading="Edit song"
            songId={song._id}
            initial={song}
            {...props}
        />
    ) : (
        <SongPending />
    )
}

function SongForm({
    heading,
    songId,
    initial,
    Link,
    onSaved,
}: Omit<Shared, 'missing'> & {
    heading: string
    /** Absent for a song that is not there yet. */
    songId?: Id<'song'>
    initial: Fields
}) {
    const { organization } = useMembership()
    const organizationId = organization._id
    const base = `/${organization.slug}/songs`
    const create = useMutation(api.catalog.song.create)
    const update = useMutation(api.catalog.song.update)
    const { run, isPending, error, dismissError } = useAct()
    const songs = useSongs(organization._id)
    const [fields, setFields] = useState<Fields>({
        artist: initial.artist,
        title: initial.title,
        genre: initial.genre,
        lyrics: initial.lyrics,
    })
    const genres = [...new Set(songs?.map(({ genre }) => genre))].sort(
        compareGenres
    )

    function change(changed: Partial<Fields>) {
        dismissError()
        setFields((current) => ({ ...current, ...changed }))
    }

    async function submit(event: FormEvent) {
        event.preventDefault()

        let savedId = songId

        const isSaved = await run(async () => {
            if (songId) {
                await update({ organizationId, songId, ...fields })
            } else {
                savedId = await create({ organizationId, ...fields })
            }
        })

        if (isSaved && savedId) {
            onSaved(savedId)
        }
    }

    return (
        <form onSubmit={submit}>
            <PageHeader
                title={heading}
                actions={
                    <>
                        <Link
                            href={songId ? `${base}/${songId}` : base}
                            className={buttonVariants({ variant: 'outline' })}
                        >
                            Cancel
                        </Link>
                        <Button
                            type="submit"
                            variant="accent"
                            {...busy(isPending)}
                        >
                            Save
                        </Button>
                    </>
                }
            />
            <div className="flex flex-col gap-5">
                <Refusal error={error} />
                <Card>
                    <CardContent className="grid gap-4 md:grid-cols-2">
                        <TextField
                            label="Title"
                            bound={SONG_TITLE}
                            autoComplete="off"
                            value={fields.title}
                            onChange={(event) =>
                                change({ title: event.target.value })
                            }
                        />
                        <TextField
                            label="Artist"
                            bound={SONG_ARTIST}
                            autoComplete="off"
                            value={fields.artist}
                            onChange={(event) =>
                                change({ artist: event.target.value })
                            }
                        />
                        <GenreField
                            value={fields.genre}
                            genres={genres}
                            onValueChange={(genre) => change({ genre })}
                        />
                    </CardContent>
                </Card>
                {/* A clipping card would hold on to the sticky bar inside. */}
                <Card className="overflow-visible">
                    <CardContent>
                        <LyricsEditor
                            organizationId={organizationId}
                            maxLength={SONG_LYRICS.maxLength}
                            value={fields.lyrics}
                            onValueChange={(lyrics) => change({ lyrics })}
                        />
                    </CardContent>
                </Card>
            </div>
        </form>
    )
}
