import { SETLIST_TITLE } from '@looney/domain/catalog'
import { Button } from '@looney/ui/components/button'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@looney/ui/components/dialog'
import { busy } from '@looney/ui/lib/busy'
import { useState, type FormEvent } from 'react'
import { useMembership } from '../../../entities/membership'
import { useAct } from '../../../shared/convex'
import { Refusal, TextField } from '../../../shared/ui'
import { useSetlistActs, type Setlist } from '../model/setlists'

export function RenameSetlist({
    setlist: { _id: setlistId, title },
    open,
    onOpenChange,
}: {
    setlist: Setlist
    open: boolean
    onOpenChange: (open: boolean) => void
}) {
    const { organization } = useMembership()
    const { rename } = useSetlistActs()
    const { run, isPending, error, dismissError } = useAct()
    // Null while nothing has been typed.
    const [draft, setDraft] = useState<string | null>(null)

    function changeOpen(next: boolean) {
        dismissError()
        setDraft(null)
        onOpenChange(next)
    }

    async function submit(event: FormEvent) {
        event.preventDefault()

        const isSaved = await run(() =>
            rename({
                organizationId: organization._id,
                setlistId,
                title: (draft ?? title).trim(),
            })
        )

        if (isSaved) {
            changeOpen(false)
        }
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => !isPending && changeOpen(next)}
        >
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Rename setlist</DialogTitle>
                </DialogHeader>
                <form className="flex flex-col gap-4" onSubmit={submit}>
                    <TextField
                        label="Title"
                        bound={SETLIST_TITLE}
                        autoComplete="off"
                        value={draft ?? title}
                        onChange={(event) => {
                            dismissError()
                            setDraft(event.target.value)
                        }}
                    />
                    <Refusal error={error} />
                    <Button type="submit" {...busy(isPending)}>
                        Save
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    )
}
