import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { parseWebAddress } from '@looney/domain/event'
import { moveBefore } from '@looney/domain/ordering'
import type { OptimisticLocalStore } from 'convex/browser'
import { useMutation } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { useMembership } from '../../../entities/membership'
import {
    useAuthenticatedPaginatedQuery,
    useAuthenticatedQuery,
} from '../../../shared/convex'

const PAST_PAGE_SIZE = 20

export type EventDetails = NonNullable<
    FunctionReturnType<typeof api.event.event.get>
>
export type ScheduleItem = EventDetails['schedule'][number]
export type UpcomingEvent = FunctionReturnType<
    typeof api.event.event.listUpcoming
>[number]
export type PastEvent = FunctionReturnType<
    typeof api.event.event.listPast
>['page'][number]

/** The next one first. Undefined while loading. */
export function useUpcomingEvents(today: string) {
    const { organization } = useMembership()

    return useAuthenticatedQuery(api.event.event.listUpcoming, {
        organizationId: organization._id,
        today,
    })
}

/** The latest one first. */
export function usePastEvents(today: string) {
    const { organization } = useMembership()

    return useAuthenticatedPaginatedQuery(
        api.event.event.listPast,
        { organizationId: organization._id, today },
        { initialNumItems: PAST_PAGE_SIZE }
    )
}

/** Null for an id that names no event here, undefined while loading. */
export function useEvent(eventId: string) {
    const { organization } = useMembership()

    return useAuthenticatedQuery(api.event.event.get, {
        organizationId: organization._id,
        eventId,
    })
}

const UNCONFIRMED = 'unconfirmed:'

/** False for an item just added, which the server has not given an id yet. */
export function isConfirmed({ _id }: ScheduleItem): boolean {
    return !_id.startsWith(UNCONFIRMED)
}

function withoutUndefined<Fields extends object>(fields: Fields) {
    return Object.fromEntries(
        Object.entries(fields).filter(([, value]) => value !== undefined)
    ) as { [Key in keyof Fields]?: Exclude<Fields[Key], undefined> }
}

/** The changes to one event. They show before the server confirms them. */
export function useEventActs(eventId: Id<'event'>) {
    const { organization } = useMembership()
    const organizationId = organization._id

    function change(
        store: OptimisticLocalStore,
        apply: (event: EventDetails) => EventDetails
    ) {
        const args = { organizationId, eventId }
        const event = store.getQuery(api.event.event.get, args)

        if (event) {
            store.setQuery(api.event.event.get, args, apply(event))
        }
    }

    function changeSchedule(
        store: OptimisticLocalStore,
        apply: (schedule: ScheduleItem[]) => ScheduleItem[]
    ) {
        change(store, (event) => ({
            ...event,
            schedule: apply(event.schedule),
        }))
    }

    const update = useMutation(api.event.event.update).withOptimisticUpdate(
        (store, { organizationId: _, eventId: __, ...fields }) =>
            change(store, (event) => {
                const next = { ...event, ...withoutUndefined(fields) }

                return {
                    ...next,
                    locationUrl:
                        parseWebAddress(next.locationUrl) ?? event.locationUrl,
                    link: parseWebAddress(next.link) ?? event.link,
                }
            })
    )
    const setCancelled = useMutation(
        api.event.event.setCancelled
    ).withOptimisticUpdate((store, { isCancelled }) =>
        change(store, (event) => ({ ...event, isCancelled }))
    )
    const addItem = useMutation(
        api.event.scheduleItem.add
    ).withOptimisticUpdate((store, { time, label }) =>
        changeSchedule(store, (schedule) => [
            ...schedule,
            {
                _id: `${UNCONFIRMED}${schedule.length}` as ScheduleItem['_id'],
                time,
                label,
            },
        ])
    )
    const updateItem = useMutation(
        api.event.scheduleItem.update
    ).withOptimisticUpdate((store, { scheduleItemId, time, label }) =>
        changeSchedule(store, (schedule) =>
            schedule.map((item) =>
                item._id === scheduleItemId ? { ...item, time, label } : item
            )
        )
    )
    const moveItem = useMutation(
        api.event.scheduleItem.move
    ).withOptimisticUpdate((store, { scheduleItemId, beforeItemId }) =>
        changeSchedule(store, (schedule) => {
            const order = moveBefore(
                schedule.map(({ _id }) => _id),
                scheduleItemId,
                beforeItemId
            )

            return order.map((id) => schedule.find(({ _id }) => _id === id)!)
        })
    )
    const removeItem = useMutation(
        api.event.scheduleItem.remove
    ).withOptimisticUpdate((store, { scheduleItemId }) =>
        changeSchedule(store, (schedule) =>
            schedule.filter(({ _id }) => _id !== scheduleItemId)
        )
    )
    const updateSlot = useMutation(
        api.event.lineupSlot.update
    ).withOptimisticUpdate(
        (store, { organizationId: _, lineupSlotId, userId, ...fields }) => {
            const member = store
                .getQuery(api.organization.membership.list, { organizationId })
                ?.find(({ user }) => user._id === userId)?.user

            change(store, (event) => ({
                ...event,
                lineup: event.lineup.map((slot) =>
                    slot._id === lineupSlotId
                        ? {
                              ...slot,
                              ...withoutUndefined(fields),
                              ...(userId === null && { person: null }),
                              ...(member && {
                                  person: { ...member, isMember: true },
                              }),
                          }
                        : slot
                ),
            }))
        }
    )

    return {
        update,
        setCancelled,
        addItem,
        updateItem,
        moveItem,
        removeItem,
        updateSlot,
    }
}
