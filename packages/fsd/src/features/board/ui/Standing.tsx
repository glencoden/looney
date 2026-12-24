import type { SessionState } from '@looney/domain/karaoke'
import { useNow } from '../../../shared/calendar'
import { useIsCutOff } from '../../../shared/convex'
import { stopwatch } from '../lib/duration'
import type { BoardContent } from '../model/board'

/** Under the title: what matters now, wherever on the board one looks. */
export function Standing({
    board: { session, live },
    state,
}: {
    board: BoardContent
    state: SessionState
}) {
    const isCutOff = useIsCutOff()
    const now = useNow()

    if (isCutOff) {
        return (
            <p
                role="status"
                className="truncate text-xs font-bold text-yellow-300"
            >
                No connection
            </p>
        )
    }

    if (state === 'not-started') {
        return (
            <p className="truncate text-xs font-bold text-yellow-300 tabular-nums">
                Starts in {stopwatch(session.startsAt - now)}
            </p>
        )
    }

    if (state === 'ended') {
        return <p className="text-xs font-medium">Ended</p>
    }

    return (
        <p className="flex text-xs font-medium tabular-nums md:hidden">
            {live ? (
                <>
                    <span className="truncate">{live.singerName}</span>
                    <span className="ml-1.5 shrink-0">
                        {stopwatch(now - (live.liveAt ?? now))}
                    </span>
                </>
            ) : (
                'Nobody is live'
            )}
        </p>
    )
}
