import { v } from 'convex/values'
import { adminMutation } from '../lib/functions'
import { renameOrganization } from './organizationModel'

export const rename = adminMutation({
    args: { name: v.string() },
    handler: async (ctx, { name }) => {
        await renameOrganization(ctx, ctx.organization._id, name)
    },
})
