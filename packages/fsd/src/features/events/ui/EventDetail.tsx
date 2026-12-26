'use client'

import { api } from '@looney/api/convex'
import {
    EVENT_TEXT_BOUNDS,
    EVENT_WEB_ADDRESS_BOUNDS,
    type EventTextField,
    type EventWebAddressField,
} from '@looney/domain/event'
import { Badge } from '@looney/ui/components/badge'
import { buttonVariants } from '@looney/ui/components/button'
import { Card } from '@looney/ui/components/card'
import { DropdownMenuItem } from '@looney/ui/components/dropdown-menu'
import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import {
    ArrowCounterClockwiseIcon,
    CalendarXIcon,
    ClockCounterClockwiseIcon,
    TrashIcon,
} from '@phosphor-icons/react'
import { useMutation } from 'convex/react'
import { useState, type ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import { useAct, useRemoval } from '../../../shared/convex'
import type { AppLink } from '../../../shared/navigation'
import {
    BackLink,
    ConfirmDialog,
    EditableText,
    hasLinks,
    LinkedText,
    Refusal,
    RowMenu,
    TextLink,
} from '../../../shared/ui'
import { useEvent, useEventActs, type EventDetails } from '../model/events'
import { EventDate } from './EventDate'
import { EventPending } from './EventPending'
import { Lineup } from './Lineup'
import { Schedule } from './Schedule'
import { WebsiteListing } from './WebsiteListing'

export function EventDetail({
    eventId,
    Link,
    missing,
    onDeleted,
    children,
}: {
    /** As the address carries it. */
    eventId: string
    Link: AppLink
    /** Shown for an address that names no event. */
    missing: ReactNode
    onDeleted: () => void
    /** What other features add to an event, such as its karaoke sessions. */
    children?: ReactNode
}) {
    const { organization } = useMembership()
    const event = useEvent(eventId)
    const deleteEvent = useMutation(api.event.event.remove)
    const { isRemoved, remove } = useRemoval(onDeleted)

    if (event === null && !isRemoved) {
        return missing
    }

    if (!event) {
        return <EventPending />
    }

    return (
        <article>
            <BackLink
                href={`/${organization.slug}/events`}
                label="Events"
                Link={Link}
            />
            <EventHeader
                event={event}
                onDelete={() =>
                    remove(() =>
                        deleteEvent({
                            organizationId: organization._id,
                            eventId: event._id,
                        })
                    )
                }
            />
            <div className="flex flex-col gap-6 lg:gap-8">
                <Essentials event={event} />
                {/* A phone reads the two columns as one, by `order`. */}
                <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
                    <div className="flex min-w-0 flex-col gap-8 max-lg:contents">
                        <Schedule event={event} />
                        <div className="max-lg:order-2">
                            <Details event={event} />
                        </div>
                    </div>
                    <div className="flex min-w-0 flex-col gap-8 max-lg:contents">
                        <Lineup event={event} />
                        <div className="max-lg:order-3">
                            <WebsiteListing event={event} />
                        </div>
                    </div>
                    {children && (
                        <div className="max-lg:order-1 lg:col-span-2">
                            {children}
                        </div>
                    )}
                </div>
                <Link
                    href={`/${organization.slug}/events/${event._id}/history`}
                    className={cn(
                        buttonVariants({ variant: 'outline' }),
                        'self-start'
                    )}
                >
                    <ClockCounterClockwiseIcon weight="bold" />
                    History
                </Link>
            </div>
        </article>
    )
}

function useSaveField({ _id: eventId }: EventDetails) {
    const { organization } = useMembership()
    const { update } = useEventActs(eventId)

    return (field: EventTextField | EventWebAddressField) => (value: string) =>
        update({
            organizationId: organization._id,
            eventId,
            [field]: value,
        })
}

function EventHeader({
    event,
    onDelete,
}: {
    event: EventDetails
    onDelete: () => Promise<unknown>
}) {
    const { organization, role } = useMembership()
    const { setCancelled } = useEventActs(event._id)
    const { run, error } = useAct()
    const save = useSaveField(event)
    const [dialog, setDialog] = useState<'cancel' | 'delete' | null>(null)
    const cancel = (isCancelled: boolean) =>
        setCancelled({
            organizationId: organization._id,
            eventId: event._id,
            isCancelled,
        })

    return (
        <header className="mb-4">
            <div className="flex items-start gap-1">
                <Text as="h1" variant="title" className="-ml-2 min-w-0 flex-1">
                    <EditableText
                        label="Title"
                        isLabelShown={false}
                        value={event.title}
                        bound={EVENT_TEXT_BOUNDS.title}
                        className="items-start px-2 py-1 [&>svg]:mt-2.5"
                        textClassName={
                            event.isCancelled
                                ? 'text-2xl font-black line-through lg:text-3xl'
                                : 'text-2xl font-black lg:text-3xl'
                        }
                        onSave={save('title')}
                    />
                </Text>
                {role === 'admin' && (
                    <RowMenu label={`Manage ${event.title}`}>
                        {event.isCancelled ? (
                            <DropdownMenuItem
                                onClick={() => run(() => cancel(false))}
                            >
                                <ArrowCounterClockwiseIcon weight="bold" />
                                Reinstate
                            </DropdownMenuItem>
                        ) : (
                            <DropdownMenuItem
                                onClick={() => setDialog('cancel')}
                            >
                                <CalendarXIcon weight="bold" />
                                Cancel event
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                            variant="destructive"
                            onClick={() => setDialog('delete')}
                        >
                            <TrashIcon weight="bold" />
                            Delete
                        </DropdownMenuItem>
                    </RowMenu>
                )}
            </div>
            {event.isCancelled && (
                <Badge variant="destructive" className="mt-1">
                    Cancelled
                </Badge>
            )}
            <Refusal error={error} />
            <ConfirmDialog
                open={dialog === 'cancel'}
                onOpenChange={(open) => setDialog(open ? 'cancel' : null)}
                title={`Cancel ${event.title}?`}
                consequence={
                    event.isPublic ? 'It leaves the website too.' : undefined
                }
                confirmLabel="Cancel event"
                dismissLabel="Keep it"
                onConfirm={() => cancel(true)}
            />
            <ConfirmDialog
                open={dialog === 'delete'}
                onOpenChange={(open) => setDialog(open ? 'delete' : null)}
                title={`Delete ${event.title}?`}
                consequence="Its schedule and lineup go too, its sessions stay."
                confirmLabel="Delete"
                onConfirm={onDelete}
            />
        </header>
    )
}

function Essentials({ event }: { event: EventDetails }) {
    const { organization } = useMembership()
    const { update } = useEventActs(event._id)
    const save = useSaveField(event)

    return (
        <Card className="gap-0 py-0 max-lg:divide-y-2 max-lg:divide-black lg:grid lg:grid-cols-3 lg:divide-x-2 lg:divide-black">
            <EventDate
                date={event.date}
                onSave={(date) =>
                    update({
                        organizationId: organization._id,
                        eventId: event._id,
                        date,
                    })
                }
            />
            <EditableText
                label="Location"
                value={event.location}
                bound={EVENT_TEXT_BOUNDS.location}
                linked={
                    event.locationUrl && (
                        <TextLink href={event.locationUrl}>
                            {event.location}
                        </TextLink>
                    )
                }
                onSave={save('location')}
            />
            <EditableText
                label="Contact person"
                value={event.contactPerson}
                bound={EVENT_TEXT_BOUNDS.contactPerson}
                placeholder="Name, phone"
                multiline
                linked={
                    hasLinks(event.contactPerson) && (
                        <LinkedText text={event.contactPerson} />
                    )
                }
                onSave={save('contactPerson')}
            />
        </Card>
    )
}

function WebAddress({ address }: { address: string }) {
    return (
        <TextLink href={address}>
            {address.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
        </TextLink>
    )
}

function Details({ event }: { event: EventDetails }) {
    const save = useSaveField(event)

    return (
        <Card className="gap-0 divide-y divide-black/15 py-0">
            <EditableText
                label="Description"
                value={event.description}
                bound={EVENT_TEXT_BOUNDS.description}
                multiline
                linked={
                    hasLinks(event.description) && (
                        <LinkedText text={event.description} />
                    )
                }
                onSave={save('description')}
            />
            <EditableText
                label="Fee"
                value={event.fee}
                bound={EVENT_TEXT_BOUNDS.fee}
                onSave={save('fee')}
            />
            <EditableText
                label="Venue or agency link"
                value={event.link}
                bound={EVENT_WEB_ADDRESS_BOUNDS.link}
                inputMode="url"
                linked={<WebAddress address={event.link} />}
                onSave={save('link')}
            />
            <EditableText
                label="Location link"
                value={event.locationUrl}
                bound={EVENT_WEB_ADDRESS_BOUNDS.locationUrl}
                inputMode="url"
                linked={<WebAddress address={event.locationUrl} />}
                onSave={save('locationUrl')}
            />
        </Card>
    )
}
