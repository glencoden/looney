import { api } from '@looney/api/convex'
import type { FunctionReturnType } from 'convex/server'
import { useMembership } from '../../../entities/membership'
import {
    useAuthenticatedPaginatedQuery,
    useAuthenticatedQuery,
} from '../../../shared/convex'

export const PAST_PAGE_SIZE = 20

export type SessionSummary = FunctionReturnType<
    typeof api.karaoke.session.listOpen
>[number]
export type SessionDetails = NonNullable<
    FunctionReturnType<typeof api.karaoke.session.get>
>

/** By their start. Undefined while loading. */
export function useOpenSessions() {
    const { organization } = useMembership()

    return useAuthenticatedQuery(api.karaoke.session.listOpen, {
        organizationId: organization._id,
    })
}

/** The latest one first. */
export function usePastSessions() {
    const { organization } = useMembership()

    return useAuthenticatedPaginatedQuery(
        api.karaoke.session.listPast,
        { organizationId: organization._id },
        { initialNumItems: PAST_PAGE_SIZE }
    )
}

/** By their start. Undefined while loading. */
export function useEventSessions(eventId: string) {
    const { organization } = useMembership()

    return useAuthenticatedQuery(api.karaoke.session.listByEvent, {
        organizationId: organization._id,
        eventId,
    })
}

/** Null for an id that names no session here, undefined while loading. */
export function useSession(sessionId: string) {
    const { organization } = useMembership()

    return useAuthenticatedQuery(api.karaoke.session.get, {
        organizationId: organization._id,
        sessionId,
    })
}
