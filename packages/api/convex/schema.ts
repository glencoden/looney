import { defineSchema } from 'convex/server'
import { catalogTables } from './catalog/tables'
import { eventTables } from './event/tables'
import { identityTables } from './identity/tables'
import { organizationTables } from './organization/tables'

export default defineSchema({
    ...catalogTables,
    ...eventTables,
    ...identityTables,
    ...organizationTables,
})
