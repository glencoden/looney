import { Card } from '@looney/ui/components/card'
import { Skeleton } from '@looney/ui/components/skeleton'

/** Has the geometry of the member list. */
export function MembersPending() {
    return (
        <Card aria-busy className="gap-0 divide-y divide-black/15 py-0">
            {[0, 1, 2].map((row) => (
                <div key={row} className="flex h-17 items-center gap-3 px-4">
                    <Skeleton className="size-8" />
                    <Skeleton className="h-4 w-40" />
                </div>
            ))}
        </Card>
    )
}
