import { Skeleton } from '@looney/ui/components/skeleton'

/** Has the geometry of the next event over a list of others. */
export function EventsPending() {
    return (
        <div aria-busy className="flex flex-col gap-8">
            <Skeleton className="h-52 lg:h-44" />
            <div className="flex flex-col gap-3">
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-84" />
            </div>
        </div>
    )
}
