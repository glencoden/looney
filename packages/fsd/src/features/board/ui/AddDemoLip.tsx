import { api } from '@looney/api/convex'
import { SINGER_NAME } from '@looney/domain/karaoke'
import { Button } from '@looney/ui/components/button'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@looney/ui/components/dialog'
import { MicrophoneStageIcon } from '@phosphor-icons/react'
import { useDeferredValue, useState } from 'react'
import { NoSongs, SongLabel } from '../../../entities/song'
import { useAuthenticatedQuery } from '../../../shared/convex'
import { matchesSearch, SearchField, TextField } from '../../../shared/ui'
import type { NewDemoLip } from '../model/commands'

/** Pressing a song adds it. */
export function AddDemoLip({
    joinCode,
    defaultSinger,
    onAdd,
}: {
    joinCode: string
    defaultSinger: string
    onAdd: (lip: NewDemoLip) => void
}) {
    const [isOpen, setIsOpen] = useState(false)
    // Kept from one demo lip to the next.
    const [singerName, setSingerName] = useState(defaultSinger)
    const [search, setSearch] = useState('')
    const deferredSearch = useDeferredValue(search)
    // Read ahead, so that the dialog opens with its songs.
    const session = useAuthenticatedQuery(api.karaoke.guest.readSession, {
        joinCode,
    })
    const songs = session?.songs.filter(
        ({ artist, title }) =>
            matchesSearch(artist, deferredSearch) ||
            matchesSearch(title, deferredSearch)
    )
    const singer = singerName.trim()

    function changeOpen(next: boolean) {
        setIsOpen(next)

        if (next) {
            setSearch('')
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={changeOpen}>
            <DialogTrigger
                render={
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Add demo lip"
                        title="Add demo lip"
                    />
                }
            >
                <MicrophoneStageIcon weight="bold" className="size-6" />
            </DialogTrigger>
            <DialogContent className="top-4 flex h-[min(40rem,calc(100dvh-2rem))] translate-y-0 flex-col sm:max-w-md md:top-1/2 md:-translate-y-1/2">
                <DialogHeader>
                    <DialogTitle>Demo lip</DialogTitle>
                </DialogHeader>
                <TextField
                    label="Singer"
                    bound={SINGER_NAME}
                    value={singerName}
                    autoComplete="off"
                    aria-invalid={singer === '' || undefined}
                    onChange={(event) => setSingerName(event.target.value)}
                />
                <SearchField
                    label="Artist or title"
                    value={search}
                    onValueChange={setSearch}
                />
                <div className="-mr-1 min-h-0 flex-1 overflow-y-auto border-2 border-black">
                    {songs?.length === 0 && <NoSongs search={deferredSearch} />}
                    <ul
                        aria-busy={!songs || undefined}
                        className="divide-y divide-black/15"
                    >
                        {songs?.map((song) => (
                            <li key={song._id}>
                                <button
                                    type="button"
                                    disabled={singer === ''}
                                    className="flex min-h-14 w-full pressable-row items-center px-3 py-2 text-left disabled:opacity-40"
                                    onClick={() => {
                                        onAdd({ song, singerName: singer })
                                        setIsOpen(false)
                                    }}
                                >
                                    <SongLabel
                                        song={song}
                                        search={deferredSearch}
                                    />
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            </DialogContent>
        </Dialog>
    )
}
