import { HOUR } from '@convex-dev/rate-limiter'
import {
    isEmailAddress,
    normalizeEmail,
    userLabel,
} from '@looney/domain/identity'
import {
    invitationExpiryFrom,
    isInvitationExpired,
} from '@looney/domain/organization'
import { internal } from '../_generated/api'
import type { Doc, Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { getUserByEmail } from '../identity/userModel'
import { limitPerKey, type RateLimit } from '../lib/rateLimit'
import { refuse } from '../lib/refuse'
import { mintSecret } from '../lib/secret'
import { getMembership } from './membershipModel'

const INVITATION_MAILS: RateLimit = {
    name: 'invitationMailPerOrganization',
    config: { kind: 'token bucket', rate: 60, period: HOUR, capacity: 20 },
}

type Inviter = { user: Doc<'user'>; organization: Doc<'organization'> }

export async function listPendingInvitations(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    return ctx.db
        .query('membership_invitation')
        .withIndex('by_organizationId_and_status_and_email', (q) =>
            q.eq('organizationId', organizationId).eq('status', 'pending')
        )
        .collect()
}

async function getPendingInvitationTo(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    email: string
) {
    return ctx.db
        .query('membership_invitation')
        .withIndex('by_organizationId_and_status_and_email', (q) =>
            q
                .eq('organizationId', organizationId)
                .eq('status', 'pending')
                .eq('email', email)
        )
        .unique()
}

async function requirePendingInvitation(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    invitationId: Id<'membership_invitation'>
) {
    const invitation = await ctx.db.get(invitationId)

    return invitation?.organizationId === organizationId &&
        invitation.status === 'pending'
        ? invitation
        : refuse('NOT_FOUND')
}

export async function getInvitationBySecret(ctx: QueryCtx, secret: string) {
    return ctx.db
        .query('membership_invitation')
        .withIndex('by_secret', (q) => q.eq('secret', secret))
        .unique()
}

async function mailInvitation(
    ctx: MutationCtx,
    { user, organization }: Inviter,
    { email, secret }: { email: string; secret: string }
) {
    await limitPerKey(ctx, INVITATION_MAILS, organization._id)
    await ctx.scheduler.runAfter(
        0,
        internal.organization.membershipInvitation.send,
        {
            to: email,
            organizationName: organization.name,
            inviter: userLabel(user),
            secret,
        }
    )
}

/** An address has at most one pending invitation per organization, expired ones included. */
export async function invite(
    ctx: MutationCtx,
    inviter: Inviter,
    address: string
) {
    const organizationId = inviter.organization._id
    const email = normalizeEmail(address)

    if (!isEmailAddress(email)) {
        refuse('EMAIL_INVALID')
    }

    const user = await getUserByEmail(ctx, email)

    if (user && (await getMembership(ctx, organizationId, user._id))) {
        refuse('ALREADY_MEMBER')
    }

    const pending = await getPendingInvitationTo(ctx, organizationId, email)

    if (pending) {
        if (!isInvitationExpired(pending.expiresAt, Date.now())) {
            refuse('ALREADY_INVITED')
        }

        await renewInvitation(ctx, inviter, pending)

        return
    }

    const secret = mintSecret()

    await ctx.db.insert('membership_invitation', {
        organizationId,
        email,
        secret,
        expiresAt: invitationExpiryFrom(Date.now()),
        status: 'pending',
        invitedByUserId: inviter.user._id,
    })
    await mailInvitation(ctx, inviter, { email, secret })
}

/** Keeps the secret, so a mail that is still on its way leads to the same invitation. */
async function renewInvitation(
    ctx: MutationCtx,
    inviter: Inviter,
    invitation: Doc<'membership_invitation'>
) {
    await ctx.db.patch(invitation._id, {
        expiresAt: invitationExpiryFrom(Date.now()),
        invitedByUserId: inviter.user._id,
    })
    await mailInvitation(ctx, inviter, invitation)
}

export async function resendInvitation(
    ctx: MutationCtx,
    inviter: Inviter,
    invitationId: Id<'membership_invitation'>
) {
    await renewInvitation(
        ctx,
        inviter,
        await requirePendingInvitation(
            ctx,
            inviter.organization._id,
            invitationId
        )
    )
}

export async function revokeInvitation(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    invitationId: Id<'membership_invitation'>
) {
    const { _id } = await requirePendingInvitation(
        ctx,
        organizationId,
        invitationId
    )

    await ctx.db.patch(_id, { status: 'revoked' })
}

/**
 * Returns the organization joined. The secret only finds the invitation: what
 * accepts it is a sign-in with the invited address. Accepting twice is
 * accepting once, and a membership that already stands keeps its role.
 */
export async function acceptInvitation(
    ctx: MutationCtx,
    user: Doc<'user'>,
    secret: string
): Promise<Doc<'organization'>> {
    const invitation = await getInvitationBySecret(ctx, secret)
    const organization =
        invitation && (await ctx.db.get(invitation.organizationId))
    if (!organization || invitation.status === 'revoked') {
        refuse('NOT_FOUND')
    }

    if (invitation.email !== normalizeEmail(user.email)) {
        refuse('INVITATION_WRONG_ADDRESS')
    }

    const membership = await getMembership(ctx, organization._id, user._id)

    if (invitation.status === 'accepted') {
        return membership ? organization : refuse('NOT_FOUND')
    }

    if (isInvitationExpired(invitation.expiresAt, Date.now())) {
        refuse('INVITATION_EXPIRED')
    }

    if (!membership) {
        await ctx.db.insert('membership', {
            organizationId: organization._id,
            userId: user._id,
            role: 'member',
        })
    }

    await ctx.db.patch(invitation._id, { status: 'accepted' })

    return organization
}

export async function deleteInvitationsTo(ctx: MutationCtx, email: string) {
    const invitations = await ctx.db
        .query('membership_invitation')
        .withIndex('by_email', (q) => q.eq('email', email))
        .collect()
    for (const { _id } of invitations) {
        await ctx.db.delete(_id)
    }
}

export async function deleteInvitationsBy(
    ctx: MutationCtx,
    userId: Id<'user'>
) {
    const invitations = await ctx.db
        .query('membership_invitation')
        .withIndex('by_invitedByUserId', (q) => q.eq('invitedByUserId', userId))
        .collect()
    for (const { _id } of invitations) {
        await ctx.db.delete(_id)
    }
}
