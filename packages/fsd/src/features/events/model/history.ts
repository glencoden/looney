import { api } from '@looney/api/convex'
import { useMembership } from '../../../entities/membership'
import { useAuthenticatedPaginatedQuery } from '../../../shared/convex'

export const HISTORY_PAGE_SIZE = 50

/** The latest one first. */
export function useEventHistory(eventId: string) {
    const { organization } = useMembership()

    return useAuthenticatedPaginatedQuery(
        api.event.eventLog.list,
        { organizationId: organization._id, eventId },
        { initialNumItems: HISTORY_PAGE_SIZE }
    )
}
