import { Button } from '@looney/ui/components/button'
import { XIcon } from '@phosphor-icons/react'
import { useEffect, useEffectEvent, type ReactNode } from 'react'
import { Refusal } from '../../../shared/ui'
import type { BoardCommands, Withdrawal } from '../model/commands'

const UNDO_MS = 8000
const REFUSAL_MS = 8000

/** What can be undone, and what was refused, at the foot of the board. */
export function Notices({
    commands: { error, dismissError, withdrawals, forget, undoWithdraw },
    canUndo,
}: {
    commands: BoardCommands
    canUndo: boolean
}) {
    return (
        <div className="flex flex-col gap-2">
            {error !== null && (
                <Expiring after={REFUSAL_MS} onExpire={dismissError}>
                    <div className="flex items-stretch gap-2">
                        <Refusal
                            error={error}
                            className="min-w-0 flex-1 items-center shadow-brutal"
                        />
                        <Button
                            variant="outline"
                            size="icon"
                            aria-label="Dismiss"
                            onClick={dismissError}
                        >
                            <XIcon weight="bold" />
                        </Button>
                    </div>
                </Expiring>
            )}
            {canUndo &&
                withdrawals.map((withdrawal) => (
                    <Expiring
                        key={withdrawal.lip._id}
                        after={UNDO_MS}
                        onExpire={() => forget(withdrawal.lip._id)}
                    >
                        <Undo
                            withdrawal={withdrawal}
                            onUndo={() => undoWithdraw(withdrawal)}
                        />
                    </Expiring>
                ))}
        </div>
    )
}

function Undo({
    withdrawal: { lip },
    onUndo,
}: {
    withdrawal: Withdrawal
    onUndo: () => void
}) {
    return (
        <div
            role="status"
            className="flex items-center gap-3 paper-sheet p-1.5 pl-3 text-black"
        >
            <span className="min-w-0 flex-1 truncate text-sm">
                <b>{lip.singerName}</b> withdrawn
            </span>
            <Button variant="accent" data-undo={lip._id} onClick={onUndo}>
                Undo
            </Button>
        </div>
    )
}

function Expiring({
    after,
    onExpire,
    children,
}: {
    after: number
    onExpire: () => void
    children: ReactNode
}) {
    const expire = useEffectEvent(onExpire)

    useEffect(() => {
        const timer = setTimeout(() => expire(), after)

        return () => clearTimeout(timer)
    }, [after])

    return children
}
