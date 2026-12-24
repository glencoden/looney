import { Skeleton } from '@looney/ui/components/skeleton'

/** Has the geometry of a `PageHeader` over a card. */
export function ScreenPending() {
    return (
        <div aria-busy>
            <div className="mb-5 flex h-11 items-center lg:mb-6">
                <Skeleton className="h-7 w-40" />
            </div>
            <Skeleton className="h-60" />
        </div>
    )
}
