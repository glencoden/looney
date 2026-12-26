import { isLastAdmin, type MembershipRole } from '@looney/domain/organization'
import type { Doc, Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { getUserProfile } from '../identity/userModel'
import { refuse } from '../lib/refuse'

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

async function getMembershipsOfOrganization(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    return ctx.db
        .query('membership')
        .withIndex('by_organizationId_and_userId', (q) =>
            q.eq('organizationId', organizationId)
        )
        .collect()
}

export async function listMembers(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    const memberships = await getMembershipsOfOrganization(ctx, organizationId)

    return Promise.all(
        memberships.map(async ({ role, userId }) => {
            const user = await getUserProfile(ctx, userId)

            if (!user) {
                throw new Error(
                    `A membership names user ${userId}, who does not exist`
                )
            }

            return { role, user }
        })
    )
}

/** Refuses to take the last admin away. */
async function requireReplaceableMembership(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    userId: Id<'user'>
): Promise<Doc<'membership'>> {
    const memberships = await getMembershipsOfOrganization(ctx, organizationId)
    const membership =
        memberships.find((candidate) => candidate.userId === userId) ??
        refuse('NOT_FOUND')
    if (isLastAdmin(memberships, membership)) {
        refuse('LAST_ADMIN')
    }

    return membership
}

export async function changeMembershipRole(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    userId: Id<'user'>,
    role: MembershipRole
) {
    const membership =
        role === 'admin'
            ? ((await getMembership(ctx, organizationId, userId)) ??
              refuse('NOT_FOUND'))
            : await requireReplaceableMembership(ctx, organizationId, userId)
    await ctx.db.patch(membership._id, { role })
}

export async function endMembership(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    userId: Id<'user'>
) {
    const { _id } = await requireReplaceableMembership(
        ctx,
        organizationId,
        userId
    )

    await ctx.db.delete(_id)
}
