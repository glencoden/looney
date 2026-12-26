import { normalizeEmail } from '@looney/domain/identity'
import type { Doc, Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'

export type AuthUserDoc = {
    _id: string
    email: string
    name: string
    image?: string | null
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

/** What the members of an organization see of each other. */
export async function getUserProfile(ctx: QueryCtx, userId: Id<'user'>) {
    const user = await ctx.db.get(userId)

    return (
        user && {
            _id: user._id,
            name: user.name,
            email: user.email,
            image: user.image,
        }
    )
}

/** The row of a person who may not have signed in yet. */
export async function ensureUser(
    ctx: MutationCtx,
    { email, name }: { email: string; name: string }
) {
    const user = await getUserByEmail(ctx, email)

    return (
        user?._id ??
        (await ctx.db.insert('user', { email: normalizeEmail(email), name }))
    )
}

export async function syncAuthUserCreated(
    ctx: MutationCtx,
    authUser: AuthUserDoc
) {
    const seeded = await getUserByEmail(ctx, authUser.email)
    const profile = {
        authId: authUser._id,
        // Empty for a person who signed up with an email code.
        name: authUser.name || seeded?.name || '',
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
        name: authUser.name || user.name,
        image: authUser.image ?? undefined,
    })
}
