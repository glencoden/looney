import { defineSchema } from 'convex/server'
import { identityTables } from './identity/tables'
import { organizationTables } from './organization/tables'

export default defineSchema({
    ...identityTables,
    ...organizationTables,
})
