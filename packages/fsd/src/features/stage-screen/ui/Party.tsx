import type { ReactNode } from 'react'

const LIGHTS = Array.from({ length: 14 }, (_, index) => ({
    left: `${(index * 37 + 6) % 100}%`,
    top: `${(index * 53 + 11) % 92}%`,
    size: `calc(${4 + ((index * 5) % 9)} * var(--u))`,
    color: ['bg-pink-500', 'bg-yellow-400', 'bg-blue-400'][index % 3]!,
    delay: `${-index * 1.7}s`,
}))

/** The hall between two songs: beams that turn, lights that drift. */
export function Party({ children }: { children: ReactNode }) {
    return (
        <main className="relative isolate flex h-full flex-col items-center justify-center overflow-hidden bg-blue-900 text-center">
            <div
                aria-hidden
                className="absolute top-1/2 left-1/2 -z-10 size-[220vmax] -translate-1/2 motion-safe:animate-beams"
            >
                <div className="size-full bg-[repeating-conic-gradient(var(--color-blue-700)_0_10deg,transparent_10deg_20deg)] mask-[radial-gradient(closest-side,#000_5%,transparent_75%)]" />
            </div>
            <div aria-hidden className="absolute inset-0 -z-10">
                {LIGHTS.map(({ left, top, size, color, delay }) => (
                    <span
                        key={left + top}
                        className={`absolute rounded-full opacity-30 blur-[calc(0.5*var(--u))] motion-safe:animate-drift ${color}`}
                        style={{
                            left,
                            top,
                            width: size,
                            height: size,
                            animationDelay: delay,
                        }}
                    />
                ))}
            </div>
            <div
                aria-hidden
                className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,transparent_45%,var(--color-blue-950))]"
            />
            {children}
        </main>
    )
}
