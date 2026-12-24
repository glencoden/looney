import { cn } from '@looney/ui/lib/utils'
import { countdown, useNow } from '../../../shared/calendar'
import { QrCode } from '../../../shared/ui'
import { Neon } from './Neon'
import { Party } from './Party'

const DAY = 24 * 60 * 60 * 1000

export function Home({ title, joinUrl }: { title: string; joinUrl: string }) {
    return (
        <Party>
            <Title>{title}</Title>
            <JoinCode url={joinUrl} className="mt-[4vh] w-[50vh]" />
            <Neon isFlickering className="mt-[3vh] text-[calc(5.4*var(--u))]">
                Scan me to sing!
            </Neon>
        </Party>
    )
}

export function Countdown({
    title,
    startsAt,
    joinUrl,
}: {
    title: string
    startsAt: number
    joinUrl: string
}) {
    const left = startsAt - useNow()

    return (
        <Party>
            <Title>{title}</Title>
            <div className="mt-[7vh] flex items-center gap-[7vw]">
                <div>
                    <p className="text-[calc(2.6*var(--u))] font-bold text-white">
                        {left < DAY ? 'Starts in' : 'Starts'}
                    </p>
                    <p className="text-[calc(10*var(--u))] leading-none font-bold text-yellow-400 tabular-nums">
                        {left < DAY
                            ? countdown(left)
                            : new Intl.DateTimeFormat('en-GB', {
                                  day: 'numeric',
                                  month: 'short',
                              }).format(startsAt)}
                    </p>
                </div>
                <JoinCode url={joinUrl} className="w-[44vh]" />
            </div>
        </Party>
    )
}

export function Ended({ title }: { title: string }) {
    return (
        <Party>
            <Title>{title}</Title>
            <Neon className="mt-[4vh] text-[calc(8*var(--u))]">
                Thanks for singing!
            </Neon>
        </Party>
    )
}

export function NoSession({ band }: { band: string }) {
    return (
        <Party>
            <Neon as="h1" className="px-[6vw] text-[calc(8*var(--u))]">
                {band}
            </Neon>
            <p className="mt-[3vh] text-[calc(2.6*var(--u))] font-medium text-blue-100">
                No open session
            </p>
        </Party>
    )
}

function Title({ children }: { children: string }) {
    return (
        <h1 className="line-clamp-2 max-w-[70vw] text-[calc(4.4*var(--u))] leading-tight font-bold text-balance text-yellow-400">
            {children}
        </h1>
    )
}

function JoinCode({ url, className }: { url: string; className: string }) {
    return (
        <div
            className={cn(
                '-rotate-2 border-[calc(0.3*var(--u))] border-black shadow-[calc(0.8*var(--u))_calc(0.8*var(--u))_0_#000]',
                className
            )}
        >
            <QrCode value={url} title="Join code" />
        </div>
    )
}
