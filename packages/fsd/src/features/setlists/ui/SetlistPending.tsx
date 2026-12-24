import { Skeleton } from '@looney/ui/components/skeleton'

/** Has the geometry of a setlist's title, public page and songs. */
export function SetlistPending() {
    return (
        <div aria-busy className="flex flex-col gap-5">
            <div className="max-lg:pt-13">
                <div className="flex h-11 items-center">
                    <Skeleton className="h-7 w-48" />
                </div>
                <Skeleton className="mt-1 h-4 w-20" />
            </div>
            <Skeleton className="h-16" />
            <Skeleton className="h-96" />
        </div>
    )
}
