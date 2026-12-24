import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { SLOT_DEFINITION_NAME } from '@looney/domain/organization'
import { Button } from '@looney/ui/components/button'
import { Card } from '@looney/ui/components/card'
import { Input } from '@looney/ui/components/input'
import { Skeleton } from '@looney/ui/components/skeleton'
import { Text } from '@looney/ui/components/text'
import { busy } from '@looney/ui/lib/busy'
import { useMutation } from 'convex/react'
import { useState, type FormEvent } from 'react'
import { useToday } from '../../../shared/calendar'
import { useAct, useAuthenticatedQuery } from '../../../shared/convex'
import { Refusal } from '../../../shared/ui'
import { SlotDefinitionRow } from './SlotDefinitionRow'

export function SlotDefinitions({
    organizationId,
}: {
    organizationId: Id<'organization'>
}) {
    const definitions = useAuthenticatedQuery(
        api.organization.slotDefinition.list,
        { organizationId }
    )

    return (
        <section className="flex flex-col gap-3">
            <Text variant="heading">Slot definitions</Text>
            <Card className="gap-0 divide-y-2 py-0">
                {definitions ? (
                    definitions.length > 0 && (
                        <ul className="divide-y divide-black/15">
                            {definitions.map((definition, index) => (
                                <SlotDefinitionRow
                                    key={definition._id}
                                    organizationId={organizationId}
                                    definition={definition}
                                    isFirst={index === 0}
                                    isLast={index === definitions.length - 1}
                                />
                            ))}
                        </ul>
                    )
                ) : (
                    <div aria-busy className="divide-y divide-black/15">
                        {[0, 1, 2, 3].map((row) => (
                            <div key={row} className="p-3">
                                <Skeleton className="h-11" />
                            </div>
                        ))}
                    </div>
                )}
                <AddSlotDefinition organizationId={organizationId} />
            </Card>
        </section>
    )
}

function AddSlotDefinition({
    organizationId,
}: {
    organizationId: Id<'organization'>
}) {
    const add = useMutation(api.organization.slotDefinition.add)
    const { run, isPending, error, dismissError } = useAct()
    const today = useToday()
    const [name, setName] = useState('')

    async function submit(event: FormEvent) {
        event.preventDefault()

        if (await run(() => add({ organizationId, name, today }))) {
            setName('')
        }
    }

    return (
        <form className="flex flex-col gap-3 bg-muted p-3" onSubmit={submit}>
            <div className="flex gap-3">
                <Input
                    aria-label="New slot definition"
                    placeholder="Keys"
                    autoComplete="off"
                    required
                    maxLength={SLOT_DEFINITION_NAME.maxLength}
                    value={name}
                    onChange={(event) => {
                        dismissError()
                        setName(event.target.value)
                    }}
                />
                <Button
                    type="submit"
                    {...busy(isPending)}
                    disabled={isPending || name.trim() === ''}
                >
                    Add
                </Button>
            </div>
            <Refusal error={error} />
        </form>
    )
}
