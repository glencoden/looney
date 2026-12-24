import { Skeleton } from '@looney/ui/components/skeleton'

/** Has the geometry of an event's title, date, schedule and lineup. */
export function EventPending() {
    return (
        <div aria-busy className="flex flex-col gap-6 pt-13">
            <div className="flex h-11 items-center">
                <Skeleton className="h-7 w-56" />
            </div>
            <Skeleton className="h-48 lg:h-18" />
            <div className="grid gap-6 lg:grid-cols-2">
                {[0, 1].map((column) => (
                    <div key={column} className="flex flex-col gap-3">
                        <Skeleton className="h-6 w-24" />
                        <Skeleton className="h-80" />
                    </div>
                ))}
            </div>
        </div>
    )
}
