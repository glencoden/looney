import { ConvexError } from 'convex/values'
import type { Doc } from '../_generated/dataModel'
import { query, type MutationCtx, type QueryCtx } from '../_generated/server'

export type AuthUserDoc = {
    _id: string
    email: string
    name: string
    image?: string | null
}

export function normalizeEmail(email: string): string {
    return email.trim().toLowerCase()
}

export async function getUserByEmail(ctx: QueryCtx, email: string) {
    return ctx.db
        .query('user')
        .withIndex('by_email', (q) => q.eq('email', normalizeEmail(email)))
        .unique()
}

export async function getCurrentUser(
    ctx: QueryCtx
): Promise<Doc<'user'> | null> {
    const identity = await ctx.auth.getUserIdentity()

    if (!identity) {
        return null
    }

    return ctx.db
        .query('user')
        .withIndex('by_authId', (q) => q.eq('authId', identity.subject))
        .unique()
}

export async function getCurrentUserOrThrow(ctx: QueryCtx) {
    const user = await getCurrentUser(ctx)

    if (!user) {
        throw new ConvexError('UNAUTHENTICATED')
    }

    return user
}

export async function syncAuthUserCreated(
    ctx: MutationCtx,
    authUser: AuthUserDoc
) {
    const seeded = await getUserByEmail(ctx, authUser.email)
    const profile = {
        authId: authUser._id,
        name: authUser.name,
        image: authUser.image ?? undefined,
    }

    if (seeded) {
        await ctx.db.patch(seeded._id, profile)
        return
    }

    await ctx.db.insert('user', {
        ...profile,
        email: normalizeEmail(authUser.email),
    })
}

export async function syncAuthUserUpdated(
    ctx: MutationCtx,
    authUser: AuthUserDoc
) {
    const user = await ctx.db
        .query('user')
        .withIndex('by_authId', (q) => q.eq('authId', authUser._id))
        .unique()

    if (!user) {
        await syncAuthUserCreated(ctx, authUser)
        return
    }

    await ctx.db.patch(user._id, {
        email: normalizeEmail(authUser.email),
        name: authUser.name,
        image: authUser.image ?? undefined,
    })
}

export const me = query({
    args: {},
    handler: async (ctx) => {
        const user = await getCurrentUser(ctx)

        if (!user) {
            return null
        }

        const memberships = await ctx.db
            .query('membership')
            .withIndex('by_userId', (q) => q.eq('userId', user._id))
            .collect()

        return {
            user,
            memberships: await Promise.all(
                memberships.map(async (membership) => ({
                    role: membership.role,
                    organization: await ctx.db.get(membership.organizationId),
                }))
            ),
        }
    },
})
