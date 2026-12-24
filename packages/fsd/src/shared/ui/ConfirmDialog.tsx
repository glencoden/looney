'use client'

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@looney/ui/components/alert-dialog'
import { busy } from '@looney/ui/lib/busy'
import { useAct } from '../convex'
import { Refusal } from './Refusal'

/** Closes once `onConfirm` resolves, and stays open with the refusal if it rejects. */
export function ConfirmDialog({
    open,
    onOpenChange,
    title,
    consequence,
    confirmLabel,
    dismissLabel = 'Cancel',
    destructive = true,
    onConfirm,
}: {
    open: boolean
    onOpenChange: (open: boolean) => void
    /** Names the thing the act is done to. */
    title: string
    /** Only what the title cannot say. */
    consequence?: string
    confirmLabel: string
    dismissLabel?: string
    destructive?: boolean
    onConfirm: () => Promise<unknown>
}) {
    const { run, isPending, error, dismissError } = useAct()

    async function confirm() {
        if (await run(onConfirm)) {
            onOpenChange(false)
        }
    }

    function changeOpen(next: boolean) {
        if (isPending) {
            return
        }

        dismissError()
        onOpenChange(next)
    }

    return (
        <AlertDialog open={open} onOpenChange={changeOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                    {consequence && (
                        <AlertDialogDescription>
                            {consequence}
                        </AlertDialogDescription>
                    )}
                </AlertDialogHeader>
                <Refusal error={error} />
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isPending}>
                        {dismissLabel}
                    </AlertDialogCancel>
                    <AlertDialogAction
                        variant={destructive ? 'destructive' : 'default'}
                        onClick={confirm}
                        {...busy(isPending)}
                    >
                        {confirmLabel}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}
