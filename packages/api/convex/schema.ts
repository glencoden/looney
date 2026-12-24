import { defineSchema } from 'convex/server'
import { analyticsTables } from './analytics/tables'
import { catalogTables } from './catalog/tables'
import { eventTables } from './event/tables'
import { identityTables } from './identity/tables'
import { karaokeTables } from './karaoke/tables'
import { organizationTables } from './organization/tables'
import { siteTables } from './site/tables'
import { stageTables } from './stage/tables'

export default defineSchema({
    ...analyticsTables,
    ...catalogTables,
    ...eventTables,
    ...identityTables,
    ...karaokeTables,
    ...organizationTables,
    ...siteTables,
    ...stageTables,
})
