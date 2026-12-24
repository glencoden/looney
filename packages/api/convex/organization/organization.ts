import { v } from 'convex/values'
import { internalMutation } from '../_generated/server'
import { adminMutation, adminQuery } from '../lib/functions'
import {
    ensureOrganization,
    renameOrganization,
    setLegacyJoinSecret as setSecret,
} from './organizationModel'

/** Run from the CLI, because there is no self-serve way to found an organization. */
export const seed = internalMutation({
    args: { name: v.string(), slug: v.string() },
    handler: async (ctx, args) => {
        await ensureOrganization(ctx, args)
    },
})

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
