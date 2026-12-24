import { classes } from '../lib/classes'
import { LipSlip } from '../../../entities/lip'
import { standingText } from '../lib/standing-text'
import type { StandingLip } from '../lib/standing'
import { useTexts } from '../model/dictionary'

const BAND = {
    sending: 'bg-blue-100 text-black',
    waiting: 'bg-blue-950 text-white',
    'up-next': 'bg-accent text-black',
    live: 'bg-black text-yellow-300',
    sung: 'bg-blue-100 text-black',
    'no-show': 'bg-blue-100 text-black',
    withdrawn: 'bg-blue-100 text-black',
}

/** The guest's own slip, with where it stands written under it. */
export function MyLip({
    lip,
    action,
    className,
}: {
    lip: StandingLip
    /** At the end of the standing. */
    action?: React.ReactNode
    className?: string
}) {
    const texts = useTexts()
    const { kind } = lip.standing

    return (
        <div
            className={classes(
                'relative border-2 border-black shadow-brutal',
                lip.isPending && 'opacity-80',
                className
            )}
        >
            <LipSlip singerName={lip.singerName} song={lip.song} isBare />
            <div
                className={classes(
                    'flex h-12 items-center gap-2 border-t-2 border-black pl-4',
                    BAND[kind]
                )}
            >
                {kind === 'live' && <Equalizer />}
                <span
                    aria-live="polite"
                    className="min-w-0 flex-1 truncate text-sm font-bold"
                >
                    {standingText(lip.standing, texts)}
                </span>
                {action}
            </div>
            {kind === 'live' && <div aria-hidden className="shimmer-border" />}
        </div>
    )
}

export function Equalizer() {
    return (
        <span aria-hidden className="flex h-4 items-end gap-0.5">
            {[0, 300, 150].map((delay) => (
                <span
                    key={delay}
                    style={{ animationDelay: `-${delay}ms` }}
                    className="h-full w-1 origin-bottom bg-current motion-safe:animate-equalize"
                />
            ))}
        </span>
    )
}
