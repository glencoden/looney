'use client'

import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { SETLIST_TITLE } from '@looney/domain/catalog'
import { Card, CardContent } from '@looney/ui/components/card'
import { Field, FieldLabel } from '@looney/ui/components/field'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@looney/ui/components/select'
import { useMutation } from 'convex/react'
import { useId, useState, type ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import type { AppLink } from '../../../shared/navigation'
import { FormScreen, TextField } from '../../../shared/ui'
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
    const [title, setTitle] = useState('')
    const [copyOf, setCopyOf] = useState<Id<'setlist'> | null>(null)
    const copyId = useId()

    if (role !== 'admin') {
        return missing
    }

    const choices = [
        { value: null, label: 'Nothing' },
        ...(setlists ?? []).map(({ _id, title: label, songIds }) => ({
            value: _id,
            label: `${label} (${songCount(songIds.length)})`,
        })),
    ]

    return (
        <FormScreen
            title="New setlist"
            cancelHref={`/${organization.slug}/setlists`}
            Link={Link}
            save={() =>
                create({
                    organizationId,
                    title,
                    ...(copyOf && { copyOf }),
                })
            }
            onSaved={onCreated}
        >
            <Card>
                <CardContent className="flex flex-col gap-4">
                    <TextField
                        label="Title"
                        bound={SETLIST_TITLE}
                        autoComplete="off"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                    />
                    <Field>
                        <FieldLabel htmlFor={copyId}>
                            Copy songs from
                        </FieldLabel>
                        <Select
                            items={choices}
                            value={copyOf}
                            onValueChange={setCopyOf}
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
        </FormScreen>
    )
}
