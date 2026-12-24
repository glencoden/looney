import type { MembershipRole } from '@looney/domain/organization'
import type { Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'

export async function getMembership(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    userId: Id<'user'>
) {
    return ctx.db
        .query('membership')
        .withIndex('by_organizationId_and_userId', (q) =>
            q.eq('organizationId', organizationId).eq('userId', userId)
        )
        .unique()
}

export async function listMembershipsOfUser(ctx: QueryCtx, userId: Id<'user'>) {
    const memberships = await ctx.db
        .query('membership')
        .withIndex('by_userId', (q) => q.eq('userId', userId))
        .collect()

    return Promise.all(
        memberships.map(async ({ role, organizationId }) => {
            const organization = await ctx.db.get(organizationId)

            if (!organization) {
                throw new Error(
                    `A membership names organization ${organizationId}, which does not exist`
                )
            }

            return {
                role,
                organization: {
                    _id: organization._id,
                    name: organization.name,
                    slug: organization.slug,
                },
            }
        })
    )
}

export async function setMembershipRole(
    ctx: MutationCtx,
    {
        organizationId,
        userId,
        role,
    }: {
        organizationId: Id<'organization'>
        userId: Id<'user'>
        role: MembershipRole
    }
) {
    const membership = await getMembership(ctx, organizationId, userId)

    if (membership) {
        await ctx.db.patch(membership._id, { role })
        return
    }

    await ctx.db.insert('membership', { organizationId, userId, role })
}

export async function deleteMembershipsOfUser(
    ctx: MutationCtx,
    userId: Id<'user'>
) {
    const memberships = await ctx.db
        .query('membership')
        .withIndex('by_userId', (q) => q.eq('userId', userId))
        .collect()

    for (const membership of memberships) {
        await ctx.db.delete(membership._id)
    }
}
