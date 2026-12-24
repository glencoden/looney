import { api } from '@looney/api/convex'
import {
    optimisticallyUpdateValueInPaginatedQuery,
    useMutation,
} from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { useMembership } from '../../../entities/membership'
import { useAuthenticatedPaginatedQuery } from '../../../shared/convex'

export const PAGE_SIZE = 20

export type ContactMessage = FunctionReturnType<
    typeof api.site.contactMessage.list
>['page'][number]

/** The latest one first. */
export function useContactMessages() {
    const { organization } = useMembership()

    return useAuthenticatedPaginatedQuery(
        api.site.contactMessage.list,
        { organizationId: organization._id },
        { initialNumItems: PAGE_SIZE }
    )
}

/** Sends the mail of a message again, which shows as pending at once. */
export function useRedeliver() {
    return useMutation(api.site.contactMessage.redeliver).withOptimisticUpdate(
        (store, { organizationId, contactMessageId }) =>
            optimisticallyUpdateValueInPaginatedQuery(
                store,
                api.site.contactMessage.list,
                { organizationId },
                (message) =>
                    message._id === contactMessageId
                        ? {
                              ...message,
                              delivery: { status: 'pending' as const },
                          }
                        : message
            )
    )
}
