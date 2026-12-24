import { api } from '@looney/api/convex'
import { ORGANIZATION_NAME } from '@looney/domain/organization'
import { Button } from '@looney/ui/components/button'
import { Card, CardContent } from '@looney/ui/components/card'
import { busy } from '@looney/ui/lib/busy'
import { useMutation } from 'convex/react'
import { useState, type FormEvent } from 'react'
import type { Membership } from '../../../entities/membership'
import { useAct } from '../../../shared/convex'
import { Refusal, TextField } from '../../../shared/ui'

export function OrganizationNameForm({
    organization: { _id: organizationId, name },
}: {
    organization: Membership['organization']
}) {
    const rename = useMutation(api.organization.organization.rename)
    const { run, isPending, error, dismissError } = useAct()
    // Null while nothing is being edited, so a rename elsewhere shows here.
    const [draft, setDraft] = useState<string | null>(null)
    const next = draft?.trim() ?? name
    const isChanged = next !== '' && next !== name

    async function submit(event: FormEvent) {
        event.preventDefault()

        if (
            isChanged &&
            (await run(() => rename({ organizationId, name: next })))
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
                            label="Organization name"
                            bound={ORGANIZATION_NAME}
                            autoComplete="off"
                            value={draft ?? name}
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
