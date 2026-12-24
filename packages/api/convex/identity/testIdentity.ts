import { isTestIdentityEmail, normalizeEmail } from '@looney/domain/identity'
import { v } from 'convex/values'
import { internalMutation } from '../_generated/server'
import {
    deleteMembershipsOfUser,
    setMembershipRole,
} from '../organization/membershipModel'
import { getOrganizationBySlug } from '../organization/organizationModel'
import { membershipRole } from '../organization/tables'
import { deleteAuthIdentity } from './authIdentity'
import { deleteCode, getCode } from './testIdentityModel'
import { ensureUser, getUserByEmail } from './userModel'

function requireTestAddress(email: string): string {
    const address = normalizeEmail(email)

    if (!isTestIdentityEmail(address)) {
        throw new Error(`${address} is not a test identity`)
    }

    return address
}

export const recordCode = internalMutation({
    args: { email: v.string(), code: v.string() },
    handler: async (ctx, { email, code }) => {
        const address = requireTestAddress(email)

        await deleteCode(ctx, address)
        await ctx.db.insert('test_identity_code', { email: address, code })
    },
})

/** Deletes what it returns, so a spent code is never read for a later sign-in. */
export const takeCode = internalMutation({
    args: { email: v.string() },
    handler: async (ctx, { email }) => {
        const address = requireTestAddress(email)
        const row = await getCode(ctx, address)

        await deleteCode(ctx, address)

        return row?.code ?? null
    },
})

export const grantRole = internalMutation({
    args: {
        email: v.string(),
        role: membershipRole,
        organizationSlug: v.optional(v.string()),
    },
    handler: async (ctx, { email, role, organizationSlug = 'looneytunez' }) => {
        const address = requireTestAddress(email)
        const organization = await getOrganizationBySlug(ctx, organizationSlug)

        if (!organization) {
            throw new Error(`No organization has the slug ${organizationSlug}`)
        }

        await setMembershipRole(ctx, {
            organizationId: organization._id,
            userId: await ensureUser(ctx, { email: address, name: 'Test' }),
            role,
        })
    },
})

export const purge = internalMutation({
    args: { email: v.string() },
    handler: async (ctx, { email }) => {
        const address = requireTestAddress(email)
        const user = await getUserByEmail(ctx, address)

        await deleteCode(ctx, address)
        await deleteAuthIdentity(ctx, address)

        if (user) {
            await deleteMembershipsOfUser(ctx, user._id)
            await ctx.db.delete(user._id)
        }
    },
})
