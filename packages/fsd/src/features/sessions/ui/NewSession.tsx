'use client'

import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { SESSION_TITLE } from '@looney/domain/karaoke'
import { buttonVariants } from '@looney/ui/components/button'
import { Card, CardContent } from '@looney/ui/components/card'
import { Field, FieldLabel } from '@looney/ui/components/field'
import { Input } from '@looney/ui/components/input'
import { Skeleton } from '@looney/ui/components/skeleton'
import { Switch } from '@looney/ui/components/switch'
import { Text } from '@looney/ui/components/text'
import { PlaylistIcon } from '@phosphor-icons/react'
import { useMutation } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { useId, useState } from 'react'
import { useMembership } from '../../../entities/membership'
import {
    formatDay,
    fromLocalDateTime,
    toLocalDateTime,
    useToday,
} from '../../../shared/calendar'
import { useAuthenticatedQuery } from '../../../shared/convex'
import type { AppLink } from '../../../shared/navigation'
import {
    EmptyState,
    FormScreen,
    PageHeader,
    TextField,
} from '../../../shared/ui'
import { defaultStart } from '../lib/default-start'
import { ChoiceField } from './ChoiceField'

type EventChoice = { _id: Id<'event'>; title: string; date: string }
type Setlist = FunctionReturnType<typeof api.catalog.setlist.list>[number]

/** Upcoming events, and the given one also when it is over. */
function useEventChoices(eventId: string | null): EventChoice[] | undefined {
    const { organization } = useMembership()
    const organizationId = organization._id
    const upcoming = useAuthenticatedQuery(api.event.event.listUpcoming, {
        organizationId,
        today: useToday(),
    })
    const given = useAuthenticatedQuery(
        api.event.event.get,
        eventId ? { organizationId, eventId } : 'skip'
    )

    if (!upcoming || (eventId && given === undefined)) {
        return undefined
    }

    const others = upcoming.filter(
        (event) => !event.isCancelled && event._id !== given?._id
    )

    return given ? [given, ...others] : others
}

export function NewSession({
    eventId,
    Link,
    onCreated,
}: {
    /** The event it was asked for, as an address carries it. */
    eventId: string | null
    Link: AppLink
    onCreated: (sessionId: string) => void
}) {
    const { organization, role } = useMembership()
    const base = `/${organization.slug}`
    const cancelHref = eventId
        ? `${base}/events/${eventId}`
        : `${base}/events/sessions`
    const events = useEventChoices(eventId)
    const setlists = useAuthenticatedQuery(api.catalog.setlist.list, {
        organizationId: organization._id,
    })

    if (setlists?.length === 0) {
        return (
            <>
                <PageHeader
                    title="New session"
                    actions={
                        <Link
                            href={cancelHref}
                            className={buttonVariants({ variant: 'outline' })}
                        >
                            Cancel
                        </Link>
                    }
                />
                <EmptyState
                    icon={PlaylistIcon}
                    line="A session needs a setlist"
                    action={
                        role === 'admin' && (
                            <Link
                                href={`${base}/setlists/new`}
                                className={buttonVariants({
                                    variant: 'accent',
                                })}
                            >
                                New setlist
                            </Link>
                        )
                    }
                />
            </>
        )
    }

    if (!setlists || !events) {
        return (
            <>
                <PageHeader title="New session" />
                <Skeleton className="h-100 max-w-2xl" />
            </>
        )
    }

    return (
        <SessionForm
            givenEventId={
                events.find(({ _id }) => _id === eventId)?._id ?? null
            }
            events={events}
            setlists={setlists}
            cancelHref={cancelHref}
            Link={Link}
            onCreated={onCreated}
        />
    )
}

function SessionForm({
    givenEventId,
    events,
    setlists,
    cancelHref,
    Link,
    onCreated,
}: {
    givenEventId: Id<'event'> | null
    events: EventChoice[]
    setlists: Setlist[]
    cancelHref: string
    Link: AppLink
    onCreated: (sessionId: string) => void
}) {
    const { organization } = useMembership()
    const create = useMutation(api.karaoke.session.create)
    const [chosenEventId, setChosenEventId] = useState(givenEventId)
    const [setlistId, setSetlistId] = useState<Id<'setlist'> | null>(
        setlists.length === 1 ? setlists[0]!._id : null
    )
    const [hideFavorites, setHideFavorites] = useState(false)
    // Null as long as they follow the event.
    const [typedTitle, setTypedTitle] = useState<string | null>(null)
    const [typedStart, setTypedStart] = useState<string | null>(null)
    const [openedAt] = useState(() => toLocalDateTime(Date.now()))
    const startId = useId()

    const event = events.find(({ _id }) => _id === chosenEventId)
    const title = typedTitle ?? event?.title ?? ''
    const start = typedStart ?? defaultStart(openedAt, event?.date ?? null)

    return (
        <FormScreen
            title="New session"
            className="max-w-2xl"
            cancelHref={cancelHref}
            Link={Link}
            save={() =>
                create({
                    organizationId: organization._id,
                    title,
                    setlistId: setlistId!,
                    hideFavorites,
                    ...(chosenEventId && { eventId: chosenEventId }),
                    // Left alone, it is the moment of creating it.
                    ...(start !== openedAt && {
                        startsAt: fromLocalDateTime(start),
                    }),
                })
            }
            onSaved={onCreated}
        >
            <Card>
                <CardContent className="flex flex-col gap-4">
                    <TextField
                        label="Title"
                        bound={SESSION_TITLE}
                        autoComplete="off"
                        value={title}
                        onChange={(change) =>
                            setTypedTitle(change.target.value)
                        }
                    />
                    <ChoiceField
                        label="Setlist"
                        required
                        choices={setlists.map(({ _id, title: label }) => ({
                            value: _id,
                            label,
                        }))}
                        value={setlistId}
                        onValueChange={setSetlistId}
                    />
                    <ChoiceField
                        label="Event"
                        choices={[
                            { value: null, label: 'None' },
                            ...events.map(({ _id, title: name, date }) => ({
                                value: _id,
                                label: `${formatDay(date, {
                                    day: 'numeric',
                                    month: 'short',
                                })} · ${name}`,
                            })),
                        ]}
                        value={chosenEventId}
                        onValueChange={setChosenEventId}
                    />
                    <Field>
                        <FieldLabel htmlFor={startId}>Start</FieldLabel>
                        <Input
                            id={startId}
                            type="datetime-local"
                            required
                            className="min-w-0"
                            value={start}
                            onChange={(change) =>
                                setTypedStart(change.target.value)
                            }
                        />
                    </Field>
                    <label className="flex min-h-11 items-center gap-3">
                        <Switch
                            checked={hideFavorites}
                            onCheckedChange={setHideFavorites}
                        />
                        <Text as="span" variant="support" strong>
                            Hide favourites from guests
                        </Text>
                    </label>
                </CardContent>
            </Card>
        </FormScreen>
    )
}
