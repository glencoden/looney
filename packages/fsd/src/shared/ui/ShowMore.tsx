import { Button } from '@looney/ui/components/button'
import { busy } from '@looney/ui/lib/busy'
import type { PaginationStatus } from 'convex/react'

/** Loads the next page of a paginated list. Absent where there is none. */
export function ShowMore({
    status,
    onLoadMore,
}: {
    status: PaginationStatus
    onLoadMore: () => void
}) {
    if (status !== 'CanLoadMore' && status !== 'LoadingMore') {
        return null
    }

    return (
        <Button
            variant="outline"
            className="self-start"
            {...busy(status === 'LoadingMore')}
            onClick={onLoadMore}
        >
            Show more
        </Button>
    )
}
