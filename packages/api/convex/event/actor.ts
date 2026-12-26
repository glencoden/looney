import type { Doc } from '../_generated/dataModel'
import type { EventActor } from './eventLedger'

/** The member who calls a function built with one of the member builders. */
export function actorOf({ user }: { user: Doc<'user'> }): EventActor {
    return { kind: 'member', userId: user._id }
}
