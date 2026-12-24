import { INVITATION_VALID_DAYS } from '@looney/domain/organization'
import { v } from 'convex/values'
import { internalAction } from '../_generated/server'
import { requireEnv } from '../lib/env'
import {
    adminMutation,
    adminQuery,
    publicQuery,
    userMutation,
} from '../lib/functions'
import { sendMail } from '../mail/send'
import {
    acceptInvitation,
    getInvitationBySecret,
    invite,
    listPendingInvitations,
    resendInvitation,
    revokeInvitation,
} from './membershipInvitationModel'

export const listPending = adminQuery({
    args: {},
    handler: async (ctx) => {
        const invitations = await listPendingInvitations(
            ctx,
            ctx.organization._id
        )

        return invitations.map(({ _id, email, expiresAt }) => ({
            _id,
            email,
            expiresAt,
        }))
    },
})

export const create = adminMutation({
    args: { email: v.string() },
    handler: async (ctx, { email }) => {
        await invite(ctx, ctx, email)
    },
})

export const resend = adminMutation({
    args: { invitationId: v.id('membership_invitation') },
    handler: async (ctx, { invitationId }) => {
        await resendInvitation(ctx, ctx, invitationId)
    },
})

export const revoke = adminMutation({
    args: { invitationId: v.id('membership_invitation') },
    handler: async (ctx, { invitationId }) => {
        await revokeInvitation(ctx, ctx.organization._id, invitationId)
    },
})

/** Null alike for a secret that never existed and an invitation revoked. */
export const bySecret = publicQuery({
    args: { secret: v.string() },
    handler: async (ctx, { secret }) => {
        const invitation = await getInvitationBySecret(ctx, secret)
        const organization =
            invitation && (await ctx.db.get(invitation.organizationId))
        if (!organization || invitation.status === 'revoked') {
            return null
        }

        if (invitation.status === 'accepted') {
            return { status: invitation.status }
        }

        return {
            status: invitation.status,
            organizationName: organization.name,
            email: invitation.email,
            expiresAt: invitation.expiresAt,
        }
    },
})

export const accept = userMutation({
    args: { secret: v.string() },
    handler: async (ctx, { secret }) => {
        const { slug } = await acceptInvitation(ctx, ctx.user, secret)

        return { organizationSlug: slug }
    },
})

export const send = internalAction({
    args: {
        to: v.string(),
        organizationName: v.string(),
        inviter: v.string(),
        secret: v.string(),
    },
    handler: async (ctx, { to, organizationName, inviter, secret }) => {
        await sendMail(ctx, {
            to,
            subject: `Join ${organizationName} on Looney`,
            text: [
                `${inviter} invited you to join ${organizationName} on Looney.`,
                `${requireEnv('SITE_URL')}/invitation/${secret}`,
                `Sign in there as ${to}. The invitation is valid for ${INVITATION_VALID_DAYS} days.`,
            ].join('\n\n'),
        })
    },
})
