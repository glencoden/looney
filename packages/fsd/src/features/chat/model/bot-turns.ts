import { api } from '@looney/api/convex'
import type { FunctionReturnType } from 'convex/server'
import { useMembership } from '../../../entities/membership'
import {
    useAuthenticatedPaginatedQuery,
    useAuthenticatedQuery,
} from '../../../shared/convex'

export const TURNS_PAGE_SIZE = 20

export type BotTurn = NonNullable<
    FunctionReturnType<typeof api.chat.botTurn.get>
>

/** The latest one first. */
export function useBotTurns() {
    const { organization } = useMembership()

    return useAuthenticatedPaginatedQuery(
        api.chat.botTurn.list,
        { organizationId: organization._id },
        { initialNumItems: TURNS_PAGE_SIZE }
    )
}

/** Null for an id that names no turn here, undefined while loading. */
export function useBotTurn(botTurnId: string) {
    const { organization } = useMembership()

    return useAuthenticatedQuery(api.chat.botTurn.get, {
        organizationId: organization._id,
        botTurnId,
    })
}

/** What became of a turn, in a word or two. */
export type TurnState = 'running' | 'failed' | 'changed' | 'unchanged'

export function stateOf({ result, calls }: BotTurn): TurnState {
    if (calls.some(({ changes }) => changes.length > 0)) {
        return 'changed'
    }

    return result === null
        ? 'running'
        : result.status === 'failed'
          ? 'failed'
          : 'unchanged'
}
