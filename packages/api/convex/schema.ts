import { defineSchema } from 'convex/server'
import { catalogTables } from './catalog/tables'
import { identityTables } from './identity/tables'
import { organizationTables } from './organization/tables'

export default defineSchema({
    ...catalogTables,
    ...identityTables,
    ...organizationTables,
})
