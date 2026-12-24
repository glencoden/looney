import { api } from '@looney/api/convex'
import type { SessionState } from '@looney/domain/karaoke'
import { Button } from '@looney/ui/components/button'
import {
    CornersInIcon,
    CornersOutIcon,
    PowerIcon,
    TrashIcon,
} from '@phosphor-icons/react'
import { useMutation } from 'convex/react'
import { useState } from 'react'
import { useMembership } from '../../../entities/membership'
import { ConfirmDialog } from '../../../shared/ui'
import type { BoardContent } from '../model/board'
import { useFullScreen } from '../model/full-screen'

export function FullScreenToggle() {
    const fullScreen = useFullScreen()

    if (!fullScreen) {
        return null
    }

    const label = fullScreen.isOn ? 'Leave full screen' : 'Full screen'

    return (
        <Button
            variant="ghost"
            size="icon"
            aria-label={label}
            title={label}
            onClick={fullScreen.toggle}
        >
            {fullScreen.isOn ? (
                <CornersInIcon weight="bold" className="size-6" />
            ) : (
                <CornersOutIcon weight="bold" className="size-6" />
            )}
        </Button>
    )
}

/** Before the start the session is deleted, afterwards it is ended. */
export function CloseSession({
    session,
    state,
    queued,
    remove,
}: {
    session: BoardContent['session']
    state: Exclude<SessionState, 'ended'>
    /** Lips that would not be called any more. */
    queued: number
    remove: (act: () => Promise<unknown>) => Promise<void>
}) {
    const { organization } = useMembership()
    const end = useMutation(api.karaoke.session.end)
    const deleteSession = useMutation(api.karaoke.session.remove)
    const [isConfirming, setIsConfirming] = useState(false)
    // Kept while the dialog is open, when the session may start.
    const [isEnding, setIsEnding] = useState(false)
    const ids = { organizationId: organization._id, sessionId: session._id }
    const label = state === 'running' ? 'End session' : 'Delete session'

    return (
        <>
            <Button
                variant="ghost"
                size="icon"
                aria-label={label}
                title={label}
                onClick={() => {
                    setIsEnding(state === 'running')
                    setIsConfirming(true)
                }}
            >
                {state === 'running' ? (
                    <PowerIcon weight="bold" className="size-6" />
                ) : (
                    <TrashIcon weight="bold" className="size-6" />
                )}
            </Button>
            <ConfirmDialog
                open={isConfirming}
                onOpenChange={setIsConfirming}
                title={`${isEnding ? 'End' : 'Delete'} ${session.title}?`}
                consequence={
                    !isEnding
                        ? 'Its join link stops working.'
                        : queued > 0
                          ? `${queued} in the queue will not be called.`
                          : undefined
                }
                confirmLabel={isEnding ? 'End session' : 'Delete'}
                onConfirm={() =>
                    isEnding ? end(ids) : remove(() => deleteSession(ids))
                }
            />
        </>
    )
}
