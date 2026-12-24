import { parseLog } from '@looney/domain/stage'
import { Card } from '@looney/ui/components/card'
import { Skeleton } from '@looney/ui/components/skeleton'
import { Text } from '@looney/ui/components/text'
import { useState } from 'react'
import { songTimeline } from '../lib/song-timeline'
import { useSongLog, type DiagnosedSong } from '../model/diagnostics'
import { Timeline, type Mark } from './Timeline'
import { MarkDetail } from './MarkDetail'

/** One song: the notes heard above the syllables they lit. */
export function SongNotes({
    sessionId,
    song,
}: {
    sessionId: string
    song: DiagnosedSong
}) {
    const log = useSongLog(sessionId, song)
    const [mark, setMark] = useState<Mark | null>(null)

    if (log === undefined) {
        return <Skeleton className="h-96" />
    }

    const timeline = songTimeline(parseLog(log), song)

    return (
        <Card className="min-w-0 gap-0 py-0">
            <header className="flex flex-col gap-2 border-b-2 border-black px-4 py-3">
                <Text variant="heading" className="break-words">
                    {song.song.artist} – {song.song.title}
                </Text>
                <Legend />
            </header>
            {timeline.steps.length + timeline.notes.length > 0 ? (
                <>
                    <Timeline
                        timeline={timeline}
                        chosen={mark}
                        onChoose={setMark}
                    />
                    <MarkDetail mark={mark} />
                </>
            ) : (
                <Text className="px-4 py-8 text-center">
                    No note and no key while this song was on
                </Text>
            )}
        </Card>
    )
}

function Legend() {
    return (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium">
            <li className="flex items-center gap-1.5">
                <span aria-hidden className="h-2.5 w-5 bg-blue-600" />
                Note
            </li>
            <li className="flex items-center gap-1.5">
                <span aria-hidden className="h-3.5 w-5 torn-note" />
                Torn note
            </li>
            <li className="flex items-center gap-1.5">
                <span aria-hidden className="border-l-2 border-black pl-1">
                    la
                </span>
                Step by note
            </li>
            <li className="flex items-center gap-1.5">
                <span
                    aria-hidden
                    className="border-l-2 border-black bg-yellow-300 px-1"
                >
                    la
                </span>
                By key or reset
            </li>
            <li className="flex items-center gap-1.5">
                <span aria-hidden>×</span>
                Moved nothing
            </li>
        </ul>
    )
}
