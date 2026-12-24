import { DragDropProvider } from '@dnd-kit/react'
import { isSortable, useSortable } from '@dnd-kit/react/sortable'
import type { Id } from '@looney/api/convex/dataModel'
import { Button } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import { DotsSixVerticalIcon, XIcon } from '@phosphor-icons/react'
import type { ComponentProps } from 'react'
import { useMembership } from '../../../entities/membership'
import { SongLabel, type Song } from '../../../entities/song'
import { useAct } from '../../../shared/convex'
import { Refusal } from '../../../shared/ui'
import { useSetlistActs } from '../model/setlists'

/** In the setlist's order. An admin drags songs by their handle and removes them. */
export function SetlistSongs({
    setlistId,
    songs,
}: {
    setlistId: Id<'setlist'>
    songs: Song[]
}) {
    const { organization, role } = useMembership()
    const { moveSong, setSong } = useSetlistActs()
    const { run, error } = useAct()
    const ids = { organizationId: organization._id, setlistId }

    const drop: ComponentProps<typeof DragDropProvider>['onDragEnd'] = ({
        canceled,
        operation: { source },
    }) => {
        if (
            canceled ||
            !isSortable(source) ||
            source.index === source.initialIndex
        ) {
            return
        }

        const moved = songs[source.initialIndex]
        const others = songs.filter((song) => song !== moved)

        if (moved) {
            void run(() =>
                moveSong({
                    ...ids,
                    songId: moved._id,
                    beforeSongId: others[source.index]?._id ?? null,
                })
            )
        }
    }

    return (
        <div className="flex flex-col gap-3">
            <Refusal error={error} />
            <DragDropProvider onDragEnd={drop}>
                <ol className="surface-paper divide-y divide-black/15 border-2 border-black bg-white shadow-brutal">
                    {songs.map((song, index) =>
                        role === 'admin' ? (
                            <SortableRow
                                key={song._id}
                                song={song}
                                index={index}
                                onRemove={() =>
                                    run(() =>
                                        setSong({
                                            ...ids,
                                            songId: song._id,
                                            isIncluded: false,
                                        })
                                    )
                                }
                            />
                        ) : (
                            <li
                                key={song._id}
                                className="flex min-h-15 items-center gap-3 px-4 py-2"
                            >
                                <Position index={index} />
                                <SongLabel song={song} />
                            </li>
                        )
                    )}
                </ol>
            </DragDropProvider>
        </div>
    )
}

function Position({ index }: { index: number }) {
    return (
        <Text variant="meta" as="span" numeric muted className="w-6 shrink-0">
            {index + 1}
        </Text>
    )
}

function SortableRow({
    song,
    index,
    onRemove,
}: {
    song: Song
    index: number
    onRemove: () => void
}) {
    const { ref, handleRef, isDragging } = useSortable({
        id: song._id,
        index,
    })

    return (
        <li
            ref={ref}
            className={cn(
                'flex min-h-15 items-center gap-1 bg-white py-1 pr-1 text-black',
                isDragging &&
                    'z-10 bg-accent shadow-brutal outline-2 outline-black'
            )}
        >
            <button
                ref={handleRef}
                type="button"
                aria-label={`Move ${song.title}`}
                className="flex h-13 w-11 shrink-0 cursor-grab touch-none items-center justify-center outline-none hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing active:bg-yellow-300"
            >
                <DotsSixVerticalIcon weight="bold" className="size-5" />
            </button>
            <Position index={index} />
            <div className="min-w-0 flex-1">
                <SongLabel song={song} />
            </div>
            <Button
                variant="ghost"
                size="icon"
                aria-label={`Remove ${song.title}`}
                onClick={onRemove}
            >
                <XIcon weight="bold" />
            </Button>
        </li>
    )
}
