'use client'

import { api } from '@looney/api/convex'
import { EVENT_TEXT_BOUNDS } from '@looney/domain/event'
import { Button, buttonVariants } from '@looney/ui/components/button'
import { Card, CardContent } from '@looney/ui/components/card'
import { Field, FieldLabel } from '@looney/ui/components/field'
import { Input } from '@looney/ui/components/input'
import { busy } from '@looney/ui/lib/busy'
import { useMutation } from 'convex/react'
import { useId, useState, type FormEvent } from 'react'
import { useMembership } from '../../../entities/membership'
import { useAct } from '../../../shared/convex'
import type { AppLink } from '../../../shared/navigation'
import { PageHeader, Refusal, TextField } from '../../../shared/ui'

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
    const { run, isPending, error, dismissError } = useAct()
    const [title, setTitle] = useState('')
    const [date, setDate] = useState('')
    const [location, setLocation] = useState('')
    const dateId = useId()

    async function submit(event: FormEvent) {
        event.preventDefault()

        let createdId: string | null = null

        await run(async () => {
            createdId = await create({
                organizationId: organization._id,
                title,
                date,
                location,
            })
        })

        if (createdId) {
            onCreated(createdId)
        }
    }

    return (
        <form className="max-w-2xl" onSubmit={submit} onChange={dismissError}>
            <PageHeader
                title="New event"
                actions={
                    <>
                        <Link
                            href={`/${organization.slug}/events`}
                            className={buttonVariants({ variant: 'outline' })}
                        >
                            Cancel
                        </Link>
                        <Button
                            type="submit"
                            variant="accent"
                            {...busy(isPending)}
                        >
                            Create
                        </Button>
                    </>
                }
            />
            <Refusal error={error} className="mb-4" />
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
        </form>
    )
}
