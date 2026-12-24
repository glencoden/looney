import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { SLOT_DEFINITION_NAME } from '@looney/domain/organization'
import { Button } from '@looney/ui/components/button'
import { Input } from '@looney/ui/components/input'
import { ArchiveIcon, ArrowDownIcon, ArrowUpIcon } from '@phosphor-icons/react'
import { useMutation } from 'convex/react'
import { useState, type KeyboardEvent } from 'react'
import { useAct } from '../../../shared/convex'
import { ConfirmDialog, Refusal } from '../../../shared/ui'
import {
    useSlotDefinitionActs,
    type SlotDefinition,
} from '../model/slot-definition-acts'

export function SlotDefinitionRow({
    organizationId,
    definition: { _id: slotDefinitionId, name },
    isFirst,
    isLast,
}: {
    organizationId: Id<'organization'>
    definition: SlotDefinition
    isFirst: boolean
    isLast: boolean
}) {
    const { rename, move } = useSlotDefinitionActs()
    const archive = useMutation(api.organization.slotDefinition.archive)
    const { run, error, dismissError } = useAct()
    // Null while nothing is being edited.
    const [draft, setDraft] = useState<string | null>(null)
    const [isArchiving, setIsArchiving] = useState(false)

    async function saveName() {
        const next = draft?.trim()

        setDraft(null)

        if (!next || next === name) {
            return
        }

        const isSaved = await run(() =>
            rename({ organizationId, slotDefinitionId, name: next })
        )

        if (!isSaved) {
            setDraft(next)
        }
    }

    function handleKey(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === 'Enter') {
            event.currentTarget.blur()
        }

        if (event.key === 'Escape') {
            dismissError()
            setDraft(null)
        }
    }

    const step = (direction: 'up' | 'down') =>
        run(() => move({ organizationId, slotDefinitionId, direction }))

    return (
        <li className="flex flex-col gap-3 p-3">
            <div className="flex items-center">
                <Input
                    aria-label={`Name of ${name}`}
                    autoComplete="off"
                    enterKeyHint="done"
                    maxLength={SLOT_DEFINITION_NAME.maxLength}
                    className="mr-2 flex-1 font-semibold"
                    value={draft ?? name}
                    onChange={(event) => {
                        dismissError()
                        setDraft(event.target.value)
                    }}
                    onBlur={saveName}
                    onKeyDown={handleKey}
                />
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Move ${name} up`}
                    disabled={isFirst}
                    onClick={() => step('up')}
                >
                    <ArrowUpIcon weight="bold" />
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Move ${name} down`}
                    disabled={isLast}
                    onClick={() => step('down')}
                >
                    <ArrowDownIcon weight="bold" />
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Archive ${name}`}
                    onClick={() => setIsArchiving(true)}
                >
                    <ArchiveIcon weight="bold" />
                </Button>
            </div>
            <Refusal error={error} />
            <ConfirmDialog
                open={isArchiving}
                onOpenChange={setIsArchiving}
                title={`Archive ${name}?`}
                consequence="Adding the same name again brings it back."
                confirmLabel="Archive"
                onConfirm={() => archive({ organizationId, slotDefinitionId })}
            />
        </li>
    )
}
