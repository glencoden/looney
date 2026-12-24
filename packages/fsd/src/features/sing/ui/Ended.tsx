import { ArrowSquareOutIcon } from './icons'
import { searchSongs } from '../lib/song-search'
import type { StandingLip } from '../lib/standing'
import { useTexts } from '../model/dictionary'
import type { GuestSession } from '../model/guest-session'
import { FeedbackForm } from './Feedback'
import { PastLips } from './MySongs'
import { Neon } from './Neon'

/** After the session: thanks, what the guest sang, a word for the band. */
export function Ended({
    session,
    lips,
    websiteUrl,
}: {
    session: GuestSession
    lips: StandingLip[]
    websiteUrl?: string
}) {
    const texts = useTexts()
    const sung = lips.filter(({ status }) => status === 'sung')

    return (
        <div className="flex h-full flex-col gap-6 overflow-y-auto overscroll-contain px-4 pt-8 pb-8 *:shrink-0">
            <header className="text-center">
                <Neon as="h1" isFlickering className="text-6xl">
                    {texts.ended.title}
                </Neon>
                <p className="mt-2 text-lg font-bold break-words">
                    {session.title}
                </p>
                <p className="font-medium break-words opacity-80">
                    {session.band}
                </p>
            </header>
            {sung.length > 0 && (
                <section>
                    <h2 className="mb-2 font-display text-2xl leading-normal">
                        {texts.ended.sung}
                    </h2>
                    <PastLips lips={sung} />
                </section>
            )}
            {session.isGuest && (
                <section>
                    <h2 className="mb-2 font-display text-2xl leading-normal">
                        {texts.feedback.title}
                    </h2>
                    <FeedbackForm
                        session={session}
                        className="flex flex-col gap-3"
                    />
                </section>
            )}
            {websiteUrl && (
                <a
                    href={websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-14 touch-manipulation items-center justify-center gap-2 border-2 border-black bg-blue-800 px-5 text-lg font-bold text-white shadow-brutal outline-none focus-visible:ring-2 focus-visible:ring-ring pressed:translate-x-1 pressed:translate-y-1 pressed:bg-blue-700 pressed:shadow-none"
                >
                    {texts.ended.website}
                    <ArrowSquareOutIcon className="size-5" />
                </a>
            )}
            <section>
                <h2 className="mb-2 font-display text-2xl leading-normal">
                    {texts.nav.songs}
                </h2>
                <ul className="divide-y divide-black/15 paper-sheet">
                    {searchSongs(session.songs, '').flatMap(({ songs }) =>
                        songs.map((song) => (
                            <li
                                key={song._id}
                                className="flex min-h-12 items-baseline gap-2 px-4 py-2 text-sm"
                            >
                                <span className="min-w-0 flex-1 font-bold break-words">
                                    {song.title}
                                </span>
                                <span className="max-w-[45%] text-right text-xs font-medium break-words text-black/65">
                                    {song.artist}
                                </span>
                            </li>
                        ))
                    )}
                </ul>
            </section>
        </div>
    )
}
