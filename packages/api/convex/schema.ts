import { defineSchema } from 'convex/server'
import { analyticsTables } from './analytics/tables'
import { catalogTables } from './catalog/tables'
import { chatTables } from './chat/tables'
import { eventTables } from './event/tables'
import { generationTables } from './generation/tables'
import { identityTables } from './identity/tables'
import { karaokeTables } from './karaoke/tables'
import { organizationTables } from './organization/tables'
import { siteTables } from './site/tables'
import { stageTables } from './stage/tables'

export default defineSchema({
    ...analyticsTables,
    ...catalogTables,
    ...chatTables,
    ...eventTables,
    ...generationTables,
    ...identityTables,
    ...karaokeTables,
    ...organizationTables,
    ...siteTables,
    ...stageTables,
})
