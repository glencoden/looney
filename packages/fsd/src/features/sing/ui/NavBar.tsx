import { classes } from '../lib/classes'
import {
    ChatCircleDotsBoldIcon,
    ChatCircleDotsFillIcon,
    MicrophoneStageBoldIcon,
    MicrophoneStageFillIcon,
    MusicNotesBoldIcon,
    MusicNotesFillIcon,
} from './icons'
import type { Screen } from '../lib/place'
import { useTexts } from '../model/dictionary'

const ICONS = {
    songs: { idle: MusicNotesBoldIcon, current: MusicNotesFillIcon },
    mine: { idle: MicrophoneStageBoldIcon, current: MicrophoneStageFillIcon },
    feedback: { idle: ChatCircleDotsBoldIcon, current: ChatCircleDotsFillIcon },
} satisfies Record<Screen, unknown>

/** The three screens, under the thumb. */
export function NavBar({
    screen,
    openLips,
    isCalled,
    onShow,
}: {
    screen: Screen
    /** How many of the guest's lips have their turn ahead. */
    openLips: number
    isCalled: boolean
    onShow: (screen: Screen) => void
}) {
    const texts = useTexts()

    return (
        <nav className="grid shrink-0 grid-cols-3 border-t-2 border-black bg-blue-950 pb-[env(safe-area-inset-bottom)] group-has-[:is(input,textarea):focus]/app:[@container_app_(max-height:420px)]:hidden">
            {(Object.keys(ICONS) as Screen[]).map((name) => {
                const isCurrent = name === screen
                const Glyph = ICONS[name][isCurrent ? 'current' : 'idle']

                return (
                    <button
                        key={name}
                        type="button"
                        aria-current={isCurrent ? 'page' : undefined}
                        onClick={() => onShow(name)}
                        className={classes(
                            'relative flex h-14 touch-manipulation flex-col items-center justify-center gap-0.5 text-xs font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset pressed:bg-blue-800',
                            isCurrent ? 'text-yellow-300' : 'text-blue-100'
                        )}
                    >
                        <span className="relative">
                            <Glyph className="size-6" />
                            {name === 'mine' && openLips > 0 && (
                                <span
                                    className={classes(
                                        'absolute -top-1.5 -right-3 flex h-4.5 min-w-4.5 items-center justify-center border-2 border-black px-0.5 text-[11px] leading-none font-bold text-black',
                                        isCalled
                                            ? 'bg-accent motion-safe:animate-pulse'
                                            : 'bg-white'
                                    )}
                                >
                                    {openLips}
                                </span>
                            )}
                        </span>
                        {texts.nav[name]}
                    </button>
                )
            })}
        </nav>
    )
}
