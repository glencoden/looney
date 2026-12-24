'use client'

import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { SETLIST_TITLE } from '@looney/domain/catalog'
import { Button, buttonVariants } from '@looney/ui/components/button'
import { Card, CardContent } from '@looney/ui/components/card'
import { Field, FieldLabel } from '@looney/ui/components/field'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@looney/ui/components/select'
import { busy } from '@looney/ui/lib/busy'
import { useMutation } from 'convex/react'
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import { useAct } from '../../../shared/convex'
import type { AppLink } from '../../../shared/navigation'
import { PageHeader, Refusal, TextField } from '../../../shared/ui'
import { songCount } from '../lib/song-count'
import { useSetlists } from '../model/setlists'

export function NewSetlist({
    Link,
    missing,
    onCreated,
}: {
    Link: AppLink
    /** Shown to a member who is not an admin. */
    missing: ReactNode
    onCreated: (setlistId: string) => void
}) {
    const { organization, role } = useMembership()
    const organizationId = organization._id
    const setlists = useSetlists()
    const create = useMutation(api.catalog.setlist.create)
    const { run, isPending, error, dismissError } = useAct()
    const [title, setTitle] = useState('')
    const [copyOf, setCopyOf] = useState<Id<'setlist'> | null>(null)
    const copyId = useId()

    if (role !== 'admin') {
        return missing
    }

    async function submit(event: FormEvent) {
        event.preventDefault()

        let createdId: string | null = null

        await run(async () => {
            createdId = await create({
                organizationId,
                title,
                ...(copyOf && { copyOf }),
            })
        })

        if (createdId) {
            onCreated(createdId)
        }
    }

    const choices = [
        { value: null, label: 'Nothing' },
        ...(setlists ?? []).map(({ _id, title: label, songIds }) => ({
            value: _id,
            label: `${label} (${songCount(songIds.length)})`,
        })),
    ]

    return (
        <form onSubmit={submit}>
            <PageHeader
                title="New setlist"
                actions={
                    <>
                        <Link
                            href={`/${organization.slug}/setlists`}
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
                        bound={SETLIST_TITLE}
                        autoComplete="off"
                        value={title}
                        onChange={(event) => {
                            dismissError()
                            setTitle(event.target.value)
                        }}
                    />
                    <Field>
                        <FieldLabel htmlFor={copyId}>
                            Copy songs from
                        </FieldLabel>
                        <Select
                            items={choices}
                            value={copyOf}
                            onValueChange={(next) => {
                                dismissError()
                                setCopyOf(next)
                            }}
                        >
                            <SelectTrigger id={copyId}>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent alignItemWithTrigger={false}>
                                {choices.map(({ value, label }) => (
                                    <SelectItem
                                        key={value ?? 'nothing'}
                                        value={value}
                                    >
                                        {label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </Field>
                </CardContent>
            </Card>
        </form>
    )
}
