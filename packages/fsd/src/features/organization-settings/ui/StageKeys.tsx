import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { STAGE_KEY_NAME } from '@looney/domain/stage'
import { Button } from '@looney/ui/components/button'
import { Card } from '@looney/ui/components/card'
import {
    Dialog,
    DialogContent,
    DialogTitle,
} from '@looney/ui/components/dialog'
import { Input } from '@looney/ui/components/input'
import { Skeleton } from '@looney/ui/components/skeleton'
import { Text } from '@looney/ui/components/text'
import { busy } from '@looney/ui/lib/busy'
import { useMutation } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { useState, type FormEvent } from 'react'
import { formatInstant } from '../../../shared/calendar'
import { useAct, useAuthenticatedQuery } from '../../../shared/convex'
import { ConfirmDialog, CopyButton, Refusal } from '../../../shared/ui'

type StageKey = FunctionReturnType<typeof api.stage.stageKey.list>[number]

export function StageKeys({
    organizationId,
}: {
    organizationId: Id<'organization'>
}) {
    const keys = useAuthenticatedQuery(api.stage.stageKey.list, {
        organizationId,
    })

    return (
        <Card className="gap-0 divide-y-2 py-0">
            {keys ? (
                keys.length > 0 && (
                    <ul className="divide-y divide-black/15">
                        {keys.map((stageKey) => (
                            <StageKeyRow
                                key={stageKey._id}
                                organizationId={organizationId}
                                stageKey={stageKey}
                            />
                        ))}
                    </ul>
                )
            ) : (
                <div aria-busy className="p-3">
                    <Skeleton className="h-11" />
                </div>
            )}
            <AddStageKey organizationId={organizationId} />
        </Card>
    )
}

function StageKeyRow({
    organizationId,
    stageKey: { _id: stageKeyId, name, createdAt, lastUsedAt },
}: {
    organizationId: Id<'organization'>
    stageKey: StageKey
}) {
    const revoke = useMutation(api.stage.stageKey.revoke)
    const [isRevoking, setIsRevoking] = useState(false)

    return (
        <li className="flex items-center gap-3 py-2 pr-2 pl-4">
            <div className="min-w-0 flex-1">
                <Text strong className="break-words">
                    {name}
                </Text>
                <Text variant="meta" muted>
                    {lastUsedAt === null
                        ? `Created ${formatInstant(createdAt)}`
                        : `Last used ${formatInstant(lastUsedAt)}`}
                </Text>
            </div>
            <Button variant="ghost" onClick={() => setIsRevoking(true)}>
                Revoke
            </Button>
            <ConfirmDialog
                open={isRevoking}
                onOpenChange={setIsRevoking}
                title={`Revoke ${name}?`}
                consequence="A stage screen that uses this key goes dark at once."
                confirmLabel="Revoke"
                onConfirm={() => revoke({ organizationId, stageKeyId })}
            />
        </li>
    )
}

function AddStageKey({
    organizationId,
}: {
    organizationId: Id<'organization'>
}) {
    const create = useMutation(api.stage.stageKey.create)
    const { run, isPending, error, dismissError } = useAct()
    const [name, setName] = useState('')
    const [created, setCreated] = useState<{
        name: string
        stageKey: string
    } | null>(null)
    // Its content stays while the dialog closes.
    const [isShown, setIsShown] = useState(false)

    async function submit(event: FormEvent) {
        event.preventDefault()

        const isCreated = await run(async () =>
            setCreated({
                name,
                stageKey: await create({ organizationId, name }),
            })
        )

        if (isCreated) {
            setIsShown(true)
            setName('')
        }
    }

    return (
        <form className="flex flex-col gap-3 bg-muted p-3" onSubmit={submit}>
            <div className="flex gap-3">
                <Input
                    aria-label="Name of a new stage key"
                    placeholder="Stage Mac"
                    autoComplete="off"
                    required
                    maxLength={STAGE_KEY_NAME.maxLength}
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
                    Create key
                </Button>
            </div>
            <Refusal error={error} />
            <Dialog open={isShown} onOpenChange={setIsShown}>
                <DialogContent>
                    {created && (
                        <CreatedKey
                            name={created.name}
                            stageKey={created.stageKey}
                        />
                    )}
                </DialogContent>
            </Dialog>
        </form>
    )
}

function CreatedKey({ name, stageKey }: { name: string; stageKey: string }) {
    const { run, error } = useAct()

    return (
        <>
            <DialogTitle className="break-words">{name}</DialogTitle>
            <Text variant="support">
                Paste this key into the stage app. It is shown only once.
            </Text>
            <code className="border-2 border-black bg-muted px-3 py-2 text-sm break-all select-all">
                {stageKey}
            </code>
            <Refusal error={error} />
            <div>
                <CopyButton text={stageKey} label="Copy key" run={run} />
            </div>
        </>
    )
}
