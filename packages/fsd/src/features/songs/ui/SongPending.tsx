import { Skeleton } from '@looney/ui/components/skeleton'

/** Has the geometry of a song's title, artist and lyrics. */
export function SongPending() {
    return (
        <div aria-busy>
            <div className="mb-2 h-11 lg:hidden" />
            <div className="flex h-11 items-center">
                <Skeleton className="h-7 w-56" />
            </div>
            <div className="mt-1 mb-5 flex h-6 items-center">
                <Skeleton className="h-4 w-36" />
            </div>
            <Skeleton className="h-96" />
        </div>
    )
}
