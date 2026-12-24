import { defineSchema } from 'convex/server'
import { catalogTables } from './catalog/tables'
import { eventTables } from './event/tables'
import { identityTables } from './identity/tables'
import { karaokeTables } from './karaoke/tables'
import { organizationTables } from './organization/tables'
import { stageTables } from './stage/tables'

export default defineSchema({
    ...catalogTables,
    ...eventTables,
    ...identityTables,
    ...karaokeTables,
    ...organizationTables,
    ...stageTables,
})
