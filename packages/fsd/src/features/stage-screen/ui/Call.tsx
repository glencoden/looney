import { cn } from '@looney/ui/lib/utils'
import { Neon } from './Neon'

const LONG_NAME = 14

/** The singer finds their name from the back of the room. */
export function Call({
    singerName,
    artist,
    title,
}: {
    singerName: string
    artist: string
    title: string
}) {
    return (
        <main className="relative isolate flex h-full flex-col items-center justify-center overflow-hidden bg-pink-700 px-[5vw] text-center">
            <div
                aria-hidden
                className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_75%_at_50%_45%,var(--color-pink-500),var(--color-pink-900))]"
            />
            <p className="border-[calc(0.3*var(--u))] border-black bg-yellow-400 px-[calc(2*var(--u))] py-[calc(0.5*var(--u))] text-[calc(3*var(--u))] leading-tight font-bold text-black shadow-[calc(0.5*var(--u))_calc(0.5*var(--u))_0_#000]">
                On stage now
            </p>
            <Neon
                as="h1"
                className={cn(
                    'mt-[3vh] line-clamp-2 max-w-full animate-pop px-[2vw] pb-[2vh] leading-[1.4] text-balance break-words',
                    singerName.length > LONG_NAME
                        ? 'text-[calc(6*var(--u))]'
                        : 'text-[calc(11*var(--u))]'
                )}
            >
                {singerName}
            </Neon>
            <p className="mt-[2vh] line-clamp-1 text-[calc(3*var(--u))] leading-snug font-medium text-white">
                {artist}
            </p>
            <p className="line-clamp-2 text-[calc(5*var(--u))] leading-tight font-bold text-balance text-white">
                {title}
            </p>
        </main>
    )
}
