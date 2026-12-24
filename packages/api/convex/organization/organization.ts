import { v } from 'convex/values'
import { adminMutation, adminQuery } from '../lib/functions'
import {
    renameOrganization,
    setLegacyJoinSecret as setSecret,
} from './organizationModel'

export const rename = adminMutation({
    args: { name: v.string() },
    handler: async (ctx, { name }) => {
        await renameOrganization(ctx, ctx.organization._id, name)
    },
})

/** Empty where the organization has none. */
export const getLegacyJoinSecret = adminQuery({
    args: {},
    handler: async (ctx) => ctx.organization.legacyJoinSecret ?? '',
})

export const setLegacyJoinSecret = adminMutation({
    args: { secret: v.string() },
    handler: async (ctx, { secret }) => {
        await setSecret(ctx, ctx.organization._id, secret)
    },
})
