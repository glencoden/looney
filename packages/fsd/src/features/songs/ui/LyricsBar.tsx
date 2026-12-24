import type { ReactNode } from 'react'

/** Stays in sight above long lyrics. */
export function LyricsBar({ children }: { children: ReactNode }) {
    return (
        <div className="sticky top-17 z-10 -mx-(--card-spacing) mb-4 flex min-h-17 flex-wrap items-center justify-between gap-3 border-y-2 border-black bg-blue-100 px-4 py-2.5">
            {children}
        </div>
    )
}
