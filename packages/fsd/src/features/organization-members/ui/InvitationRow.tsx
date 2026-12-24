import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { DropdownMenuItem } from '@looney/ui/components/dropdown-menu'
import { Text } from '@looney/ui/components/text'
import { PaperPlaneTiltIcon, XIcon } from '@phosphor-icons/react'
import { useMutation } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import { useState } from 'react'
import { useAct } from '../../../shared/convex'
import { ConfirmDialog, Refusal } from '../../../shared/ui'
import { expiryLabel } from '../lib/expiry-label'
import { RowMenu } from './RowMenu'

type Invitation = FunctionReturnType<
    typeof api.organization.membershipInvitation.listPending
>[number]

export function InvitationRow({
    organizationId,
    invitation: { _id: invitationId, email, expiresAt },
}: {
    organizationId: Id<'organization'>
    invitation: Invitation
}) {
    const resend = useMutation(api.organization.membershipInvitation.resend)
    const revoke = useMutation(api.organization.membershipInvitation.revoke)
    const { run, isPending, error } = useAct()
    const [now] = useState(() => Date.now())
    const [isSentAgain, setIsSentAgain] = useState(false)
    const [isRevoking, setIsRevoking] = useState(false)

    async function sendAgain() {
        setIsSentAgain(false)
        setIsSentAgain(
            await run(() => resend({ organizationId, invitationId }))
        )
    }

    return (
        <li className="flex flex-col gap-3 px-4 py-3">
            <div className="flex min-h-11 items-center gap-3">
                <div className="min-w-0 flex-1">
                    <Text variant="support" strong className="break-words">
                        {email}
                    </Text>
                    <Text
                        variant="meta"
                        muted
                        aria-live="polite"
                        className={isPending ? 'animate-pulse' : undefined}
                    >
                        {isPending && 'Sending again · '}
                        {isSentAgain && 'Sent again · '}
                        {expiryLabel(expiresAt, now)}
                    </Text>
                </div>
                <RowMenu label={`Manage the invitation of ${email}`}>
                    <DropdownMenuItem onClick={sendAgain}>
                        <PaperPlaneTiltIcon weight="bold" />
                        Send again
                    </DropdownMenuItem>
                    <DropdownMenuItem
                        variant="destructive"
                        onClick={() => setIsRevoking(true)}
                    >
                        <XIcon weight="bold" />
                        Revoke
                    </DropdownMenuItem>
                </RowMenu>
            </div>
            <Refusal error={error} />
            <ConfirmDialog
                open={isRevoking}
                onOpenChange={setIsRevoking}
                title={`Revoke the invitation of ${email}?`}
                confirmLabel="Revoke"
                onConfirm={() => revoke({ organizationId, invitationId })}
            />
        </li>
    )
}
