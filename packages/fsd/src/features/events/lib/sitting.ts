import type { api } from '@looney/api/convex'
import type { FunctionReturnType } from 'convex/server'

export type HistoryEntry = FunctionReturnType<
    typeof api.event.eventLog.list
>['page'][number]

const SITTING_MS = 10 * 60 * 1000

function actorKey({ actor }: HistoryEntry): string {
    switch (actor.kind) {
        case 'member':
            return actor.person?._id ?? 'gone'
        case 'bot':
            // What one message led to stands under the one reason for it.
            return `${actor.botTurnId} ${actor.reason}`
        case 'system':
            return actor.reason
    }
}

/**
 * Puts together what one person changed in one sitting, so that it stands
 * under their name once. Keeps the order.
 */
export function groupBySitting(entries: HistoryEntry[]): HistoryEntry[][] {
    const groups: HistoryEntry[][] = []

    for (const entry of entries) {
        const group = groups.at(-1)
        const last = group?.at(-1)

        if (
            last &&
            actorKey(last) === actorKey(entry) &&
            last.at - entry.at < SITTING_MS
        ) {
            group!.push(entry)
        } else {
            groups.push([entry])
        }
    }

    return groups
}
