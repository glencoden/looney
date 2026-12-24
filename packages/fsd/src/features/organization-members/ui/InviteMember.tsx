import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { EMAIL_ADDRESS } from '@looney/domain/identity'
import { Button } from '@looney/ui/components/button'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@looney/ui/components/dialog'
import { busy } from '@looney/ui/lib/busy'
import { UserPlusIcon } from '@phosphor-icons/react'
import { useMutation } from 'convex/react'
import { useState, type FormEvent } from 'react'
import { useAct } from '../../../shared/convex'
import { Refusal, TextField } from '../../../shared/ui'

export function InviteMember({
    organizationId,
}: {
    organizationId: Id<'organization'>
}) {
    const invite = useMutation(api.organization.membershipInvitation.create)
    const { run, isPending, error, dismissError } = useAct()
    const [isOpen, setIsOpen] = useState(false)
    const [email, setEmail] = useState('')

    function changeOpen(open: boolean) {
        if (isPending) {
            return
        }

        dismissError()
        setEmail('')
        setIsOpen(open)
    }

    async function submit(event: FormEvent) {
        event.preventDefault()

        if (await run(() => invite({ organizationId, email }))) {
            setEmail('')
            setIsOpen(false)
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={changeOpen}>
            <DialogTrigger render={<Button variant="accent" />}>
                <UserPlusIcon weight="bold" />
                Invite
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Invite a member</DialogTitle>
                </DialogHeader>
                <form className="flex flex-col gap-4" onSubmit={submit}>
                    <TextField
                        label="Email"
                        bound={EMAIL_ADDRESS}
                        type="email"
                        autoComplete="off"
                        value={email}
                        onChange={(event) => {
                            dismissError()
                            setEmail(event.target.value)
                        }}
                    />
                    <Refusal error={error} />
                    <Button type="submit" {...busy(isPending)}>
                        Send invitation
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    )
}
