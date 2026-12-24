import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { LEGACY_JOIN_SECRET } from '@looney/domain/organization'
import { Button } from '@looney/ui/components/button'
import { Card, CardContent } from '@looney/ui/components/card'
import { busy } from '@looney/ui/lib/busy'
import { useMutation } from 'convex/react'
import { useState, type FormEvent } from 'react'
import { useAct, useAuthenticatedQuery } from '../../../shared/convex'
import { Refusal, TextField } from '../../../shared/ui'

/** Takes a join link printed for the old product, or only its secret. */
export function LegacyJoinSecretForm({
    organizationId,
}: {
    organizationId: Id<'organization'>
}) {
    const stored = useAuthenticatedQuery(
        api.organization.organization.getLegacyJoinSecret,
        { organizationId }
    )
    const save = useMutation(api.organization.organization.setLegacyJoinSecret)
    const { run, isPending, error, dismissError } = useAct()
    // Null while nothing is being edited.
    const [draft, setDraft] = useState<string | null>(null)
    const isChanged = draft !== null && draft.trim() !== stored

    async function submit(event: FormEvent) {
        event.preventDefault()

        if (
            isChanged &&
            (await run(() => save({ organizationId, secret: draft })))
        ) {
            setDraft(null)
        }
    }

    return (
        <Card>
            <CardContent>
                <form className="flex flex-col gap-4" onSubmit={submit}>
                    <div className="flex items-end gap-3">
                        <TextField
                            label="Old join link"
                            bound={LEGACY_JOIN_SECRET}
                            autoComplete="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            placeholder="…/start/…"
                            disabled={stored === undefined}
                            value={draft ?? stored ?? ''}
                            onChange={(event) => {
                                dismissError()
                                setDraft(event.target.value)
                            }}
                        />
                        <Button
                            type="submit"
                            {...busy(isPending)}
                            disabled={isPending || !isChanged}
                        >
                            Save
                        </Button>
                    </div>
                    <Refusal error={error} />
                </form>
            </CardContent>
        </Card>
    )
}
