import { v } from 'convex/values'
import { internalMutation, internalQuery } from '../_generated/server'
import { ensureUser } from '../identity/userModel'
import {
    adminMutation,
    memberMutation,
    memberQuery,
    requireAdmin,
} from '../lib/functions'
import {
    changeMembershipRole,
    endMembership,
    listMembers,
    setMembershipRole,
} from './membershipModel'
import { ensureOrganization } from './organizationModel'
import { membershipRole } from './tables'

/**
 * Idempotent: creates the organization and the person's user row where
 * either is missing, then sets the membership role. Run from the CLI,
 * because there is no self-serve way to found an organization.
 */
export const seed = internalMutation({
    args: {
        organizationName: v.string(),
        organizationSlug: v.string(),
        email: v.string(),
        name: v.string(),
        role: membershipRole,
    },
    handler: async (ctx, args) => {
        const organizationId = await ensureOrganization(ctx, {
            name: args.organizationName,
            slug: args.organizationSlug,
        })
        const userId = await ensureUser(ctx, args)

        await setMembershipRole(ctx, {
            organizationId,
            userId,
            role: args.role,
        })
    },
})

export const list = memberQuery({
    args: {},
    handler: (ctx) => listMembers(ctx, ctx.organization._id),
})

export const changeRole = adminMutation({
    args: { userId: v.id('user'), role: membershipRole },
    handler: async (ctx, { userId, role }) => {
        await changeMembershipRole(ctx, ctx.organization._id, userId, role)
    },
})

export const remove = adminMutation({
    args: { userId: v.id('user') },
    handler: async (ctx, { userId }) => {
        await endMembership(ctx, ctx.organization._id, userId)
    },
})

export const leave = memberMutation({
    args: {},
    handler: async (ctx) => {
        await endMembership(ctx, ctx.organization._id, ctx.user._id)
    },
})

/** Refuses anyone but an admin of the organization. For `adminAction`. */
export const requireAdminRole = internalQuery({
    args: { organizationId: v.id('organization') },
    handler: async (ctx, { organizationId }): Promise<null> => {
        await requireAdmin(ctx, organizationId)

        return null
    },
})
