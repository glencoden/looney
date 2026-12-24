import { Skeleton } from '@looney/ui/components/skeleton'

/** Has the geometry of a session's title, join code and facts. */
export function SessionPending() {
    return (
        <div aria-busy className="flex flex-col gap-6 pt-13">
            <div className="flex h-11 items-center">
                <Skeleton className="h-7 w-56" />
            </div>
            <div className="grid gap-6 lg:grid-cols-[24rem_minmax(0,1fr)] lg:gap-8">
                <Skeleton className="aspect-[5/6]" />
                <Skeleton className="h-64" />
            </div>
        </div>
    )
}
