import {
    customAction,
    customCtx,
    customMutation,
    customQuery,
} from 'convex-helpers/server/customFunctions'
import { v } from 'convex/values'
import { internal } from '../_generated/api'
import type { Id } from '../_generated/dataModel'
import {
    action,
    mutation,
    query,
    type ActionCtx,
    type QueryCtx,
} from '../_generated/server'
import { getCurrentUser } from '../identity/userModel'
import { getGuestByToken } from '../karaoke/guestModel'
import { getMembership } from '../organization/membershipModel'
import { getStageKeyBySecret } from '../stage/stageKeyModel'
import { refuse } from './refuse'

async function requireUser(ctx: QueryCtx) {
    return (await getCurrentUser(ctx)) ?? refuse('NOT_SIGNED_IN')
}

async function requireMember(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    const user = await requireUser(ctx)
    const membership = await getMembership(ctx, organizationId, user._id)
    const organization = await ctx.db.get(organizationId)

    if (!membership || !organization) {
        refuse('NOT_FOUND')
    }

    return { user, membership, organization }
}

export async function requireAdmin(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    const member = await requireMember(ctx, organizationId)

    if (member.membership.role !== 'admin') {
        refuse('ADMIN_ONLY')
    }

    return member
}

/** An unknown token is answered like one whose session has been deleted. */
async function requireGuest(ctx: QueryCtx, guestToken: string) {
    const guest = await getGuestByToken(ctx, guestToken)
    const session = guest && (await ctx.db.get(guest.sessionId))

    if (!session) {
        refuse('NOT_FOUND')
    }

    return { guest, session }
}

/** A revoked key is answered like one that never was. */
async function requireStage(ctx: QueryCtx, secret: string) {
    const stageKey = await getStageKeyBySecret(ctx, secret)
    const organization = stageKey && (await ctx.db.get(stageKey.organizationId))

    if (!organization) {
        refuse('STAGE_KEY_UNKNOWN')
    }

    return { stageKey, organization }
}

const signedIn = customCtx(async (ctx: QueryCtx) => ({
    user: await requireUser(ctx),
}))

const organizationArgs = { organizationId: v.id('organization') }

const asMember = {
    args: organizationArgs,
    input: async (
        ctx: QueryCtx,
        { organizationId }: { organizationId: Id<'organization'> }
    ) => ({ ctx: await requireMember(ctx, organizationId), args: {} }),
}

const asAdmin = {
    args: organizationArgs,
    input: async (
        ctx: QueryCtx,
        { organizationId }: { organizationId: Id<'organization'> }
    ) => ({ ctx: await requireAdmin(ctx, organizationId), args: {} }),
}

const asGuest = {
    args: { guestToken: v.string() },
    input: async (ctx: QueryCtx, { guestToken }: { guestToken: string }) => ({
        ctx: await requireGuest(ctx, guestToken),
        args: {},
    }),
}

const asStage = {
    args: { stageKey: v.string() },
    input: async (ctx: QueryCtx, { stageKey }: { stageKey: string }) => ({
        ctx: await requireStage(ctx, stageKey),
        args: {},
    }),
}

export const publicQuery = query
export const publicMutation = mutation

export const userQuery = customQuery(query, signedIn)
export const userMutation = customMutation(mutation, signedIn)

export const memberQuery = customQuery(query, asMember)
export const memberMutation = customMutation(mutation, asMember)

export const adminQuery = customQuery(query, asAdmin)
export const adminMutation = customMutation(mutation, asAdmin)

/**
 * An action reads no table, so a query answers whether its caller is an admin.
 * The handler gets `ctx.organizationId` and must write through mutations.
 */
export const adminAction = customAction(action, {
    args: organizationArgs,
    input: async (
        ctx: ActionCtx,
        { organizationId }: { organizationId: Id<'organization'> }
    ) => {
        await ctx.runQuery(internal.organization.membership.requireAdminRole, {
            organizationId,
        })

        return { ctx: { organizationId }, args: {} }
    },
})

export const guestQuery = customQuery(query, asGuest)
export const guestMutation = customMutation(mutation, asGuest)

export const stageQuery = customQuery(query, asStage)
export const stageMutation = customMutation(mutation, asStage)
