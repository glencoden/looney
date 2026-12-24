import { v } from 'convex/values'
import { internalMutation } from '../_generated/server'
import { ensureUser } from '../identity/userModel'
import { setMembershipRole } from './membershipModel'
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
