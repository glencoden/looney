'use client'

import { api } from '@looney/api/convex'
import { EVENT_TEXT_BOUNDS } from '@looney/domain/event'
import { Card, CardContent } from '@looney/ui/components/card'
import { Field, FieldLabel } from '@looney/ui/components/field'
import { Input } from '@looney/ui/components/input'
import { useMutation } from 'convex/react'
import { useId, useState } from 'react'
import { useMembership } from '../../../entities/membership'
import type { AppLink } from '../../../shared/navigation'
import { FormScreen, TextField } from '../../../shared/ui'

/** Asks for the least an event needs. Its page takes the rest. */
export function NewEvent({
    Link,
    onCreated,
}: {
    Link: AppLink
    onCreated: (eventId: string) => void
}) {
    const { organization } = useMembership()
    const create = useMutation(api.event.event.create)
    const [title, setTitle] = useState('')
    const [date, setDate] = useState('')
    const [location, setLocation] = useState('')
    const dateId = useId()

    return (
        <FormScreen
            title="New event"
            className="max-w-2xl"
            cancelHref={`/${organization.slug}/events`}
            Link={Link}
            save={() =>
                create({
                    organizationId: organization._id,
                    title,
                    date,
                    location,
                })
            }
            onSaved={onCreated}
        >
            <Card>
                <CardContent className="flex flex-col gap-4">
                    <TextField
                        label="Title"
                        bound={EVENT_TEXT_BOUNDS.title}
                        autoComplete="off"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                    />
                    <Field>
                        <FieldLabel htmlFor={dateId}>Date</FieldLabel>
                        <Input
                            id={dateId}
                            type="date"
                            required
                            value={date}
                            onChange={(event) => setDate(event.target.value)}
                        />
                    </Field>
                    <TextField
                        label="Location"
                        bound={EVENT_TEXT_BOUNDS.location}
                        autoComplete="off"
                        value={location}
                        onChange={(event) => setLocation(event.target.value)}
                    />
                </CardContent>
            </Card>
        </FormScreen>
    )
}
