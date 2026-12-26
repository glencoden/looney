import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { INGEST_SECRET_NAME } from '@looney/domain/chat'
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

type IngestSecret = FunctionReturnType<
    typeof api.chat.ingestSecret.list
>[number]

export function IngestSecrets({
    organizationId,
}: {
    organizationId: Id<'organization'>
}) {
    const secrets = useAuthenticatedQuery(api.chat.ingestSecret.list, {
        organizationId,
    })

    return (
        <Card className="gap-0 divide-y-2 py-0">
            <Text as="h3" variant="support" strong className="px-4 py-3">
                Ingest secrets
            </Text>
            {secrets ? (
                secrets.length > 0 && (
                    <ul className="divide-y divide-black/15">
                        {secrets.map((ingestSecret) => (
                            <IngestSecretRow
                                key={ingestSecret._id}
                                organizationId={organizationId}
                                ingestSecret={ingestSecret}
                            />
                        ))}
                    </ul>
                )
            ) : (
                <div aria-busy className="p-3">
                    <Skeleton className="h-11" />
                </div>
            )}
            <AddIngestSecret organizationId={organizationId} />
        </Card>
    )
}

function IngestSecretRow({
    organizationId,
    ingestSecret: { _id: ingestSecretId, name, createdAt, lastUsedAt },
}: {
    organizationId: Id<'organization'>
    ingestSecret: IngestSecret
}) {
    const revoke = useMutation(api.chat.ingestSecret.revoke)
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
                consequence="A watcher that uses this secret delivers nothing more."
                confirmLabel="Revoke"
                onConfirm={() => revoke({ organizationId, ingestSecretId })}
            />
        </li>
    )
}

function AddIngestSecret({
    organizationId,
}: {
    organizationId: Id<'organization'>
}) {
    const create = useMutation(api.chat.ingestSecret.create)
    const { run, isPending, error, dismissError } = useAct()
    const [name, setName] = useState('')
    const [created, setCreated] = useState<{
        name: string
        ingestSecret: string
    } | null>(null)
    // Its content stays while the dialog closes.
    const [isShown, setIsShown] = useState(false)

    async function submit(event: FormEvent) {
        event.preventDefault()

        const isCreated = await run(async () =>
            setCreated({
                name,
                ingestSecret: await create({ organizationId, name }),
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
                    aria-label="Name of a new ingest secret"
                    placeholder="Server"
                    autoComplete="off"
                    required
                    maxLength={INGEST_SECRET_NAME.maxLength}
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
                    Create secret
                </Button>
            </div>
            <Refusal error={error} />
            <Dialog open={isShown} onOpenChange={setIsShown}>
                <DialogContent>
                    {created && (
                        <CreatedSecret
                            name={created.name}
                            ingestSecret={created.ingestSecret}
                        />
                    )}
                </DialogContent>
            </Dialog>
        </form>
    )
}

function CreatedSecret({
    name,
    ingestSecret,
}: {
    name: string
    ingestSecret: string
}) {
    const { run, error } = useAct()

    return (
        <>
            <DialogTitle className="break-words">{name}</DialogTitle>
            <Text variant="support">
                This is the watcher’s INGEST_SECRET. It is shown only once.
            </Text>
            <code className="border-2 border-black bg-muted px-3 py-2 text-sm break-all select-all">
                {ingestSecret}
            </code>
            <Refusal error={error} />
            <div>
                <CopyButton text={ingestSecret} label="Copy secret" run={run} />
            </div>
        </>
    )
}
