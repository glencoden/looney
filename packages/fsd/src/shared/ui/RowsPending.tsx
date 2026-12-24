import { Skeleton } from '@looney/ui/components/skeleton'

/** Has the geometry of a list of two-line rows on paper. */
export function RowsPending({ count = 9 }: { count?: number }) {
    return (
        <div aria-busy className="divide-y divide-black/15">
            {Array.from({ length: count }, (_, row) => (
                <div
                    key={row}
                    className="flex h-15 flex-col justify-center gap-2 px-4"
                >
                    <Skeleton className="h-3.5 w-3/5" />
                    <Skeleton className="h-3 w-2/5" />
                </div>
            ))}
        </div>
    )
}
