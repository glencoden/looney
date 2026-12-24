import { api } from '@looney/api/convex'
import type { FunctionReturnType } from 'convex/server'
import type { Membership } from '../../../entities/membership'
import { useAuthenticatedQuery } from '../../../shared/convex'

export type BoardContent = NonNullable<
    FunctionReturnType<typeof api.karaoke.board.read>
>
export type Lip = BoardContent['waiting'][number]
export type LipId = Lip['_id']

/** What the board's functions take. */
export type BoardIds = {
    organizationId: Membership['organization']['_id']
    /** As the address carries it. */
    sessionId: string
}

/** Null for an id that names no session here, undefined while loading. */
export function useBoard(ids: BoardIds) {
    return useAuthenticatedQuery(api.karaoke.board.read, ids)
}
