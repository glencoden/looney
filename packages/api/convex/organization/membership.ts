import { v } from 'convex/values'
import { internalMutation } from '../_generated/server'
import { membershipRole } from './tables'
import { getUserByEmail, normalizeEmail } from '../identity/user'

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
        const organization = await ctx.db
            .query('organization')
            .withIndex('by_slug', (q) => q.eq('slug', args.organizationSlug))
            .unique()

        const organizationId =
            organization?._id ??
            (await ctx.db.insert('organization', {
                name: args.organizationName,
                slug: args.organizationSlug,
            }))

        const user = await getUserByEmail(ctx, args.email)

        const userId =
            user?._id ??
            (await ctx.db.insert('user', {
                email: normalizeEmail(args.email),
                name: args.name,
            }))

        const membership = await ctx.db
            .query('membership')
            .withIndex('by_organizationId_and_userId', (q) =>
                q.eq('organizationId', organizationId).eq('userId', userId)
            )
            .unique()

        if (membership) {
            await ctx.db.patch(membership._id, { role: args.role })
            return
        }

        await ctx.db.insert('membership', {
            organizationId,
            userId,
            role: args.role,
        })
    },
})
