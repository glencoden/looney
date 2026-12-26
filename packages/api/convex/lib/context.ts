import type { GenericDatabaseWriter } from 'convex/server'
import type { DataModel } from '../_generated/dataModel'
import type {
    DatabaseReader,
    MutationCtx as UnguardedMutationCtx,
} from '../_generated/server'

/** Written by `event/eventLedger.ts` alone, which logs every change. */
type LedgerTable =
    'event' | 'event_change' | 'event_lineup_slot' | 'event_schedule_item'

/**
 * What a model function gets of a mutation: it reads every table, and writes
 * all but those of the ledger.
 */
export type MutationCtx = Omit<UnguardedMutationCtx, 'db'> & {
    db: DatabaseReader &
        Pick<
            GenericDatabaseWriter<Omit<DataModel, LedgerTable>>,
            'insert' | 'patch' | 'replace' | 'delete'
        >
}
