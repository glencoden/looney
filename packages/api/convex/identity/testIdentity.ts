import {
    isTestIdentityEmail,
    normalizeEmail,
    testRunOf,
} from '@looney/domain/identity'
import { v } from 'convex/values'
import { internalMutation, internalQuery } from '../_generated/server'
import { deleteSetlistsOfTestRun } from '../catalog/setlistModel'
import { deleteSongsOfTestRun } from '../catalog/songModel'
import { forgetMemberOfSenders } from '../chat/chatSenderModel'
import { eraseChatOfTestRun } from '../chat/testRunModel'
import { eraseEventsOfTestRun } from '../event/eventModel'
import { openSlotsOfUser } from '../event/lineupSlotModel'
import { deleteSessionsOfTestRun } from '../karaoke/sessionModel'
import type { MutationCtx } from '../lib/context'
import {
    deleteInvitationsBy,
    deleteInvitationsTo,
} from '../organization/membershipInvitationModel'
import {
    deleteMembershipsOfUser,
    setMembershipRole,
} from '../organization/membershipModel'
import {
    getOrganizationBySlug,
    requireOrganizationBySlug,
} from '../organization/organizationModel'
import { membershipRole } from '../organization/tables'
import { deleteContactMessagesOfTestRun } from '../site/contactMessageModel'
import { deleteStageKeysOfTestRun } from '../stage/stageKeyModel'
import { deleteAuthIdentity } from './authIdentity'
import {
    deleteCode,
    deleteMails,
    getCode,
    getLatestMail,
} from './testIdentityModel'
import { ensureUser, getUserByEmail } from './userModel'

/** Where the end-to-end suite works. A purge deletes rows nowhere else. */
export const TEST_ORGANIZATION_SLUG = 'test-band'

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

export const recordMail = internalMutation({
    args: { to: v.string(), subject: v.string(), text: v.string() },
    handler: async (ctx, { to, subject, text }) => {
        await ctx.db.insert('test_identity_mail', {
            email: requireTestAddress(to),
            subject,
            text,
        })
    },
})

export const latestMail = internalQuery({
    args: { email: v.string() },
    handler: async (ctx, { email }) => {
        const mail = await getLatestMail(ctx, requireTestAddress(email))

        return mail && { subject: mail.subject, text: mail.text }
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
        const organization = await requireOrganizationBySlug(
            ctx,
            organizationSlug
        )

        await setMembershipRole(ctx, {
            organizationId: organization._id,
            userId: await ensureUser(ctx, { email: address, name: 'Test' }),
            role,
        })
    },
})

/** What a run created carries its name, and lies in the test organization. */
async function purgeTestRun(ctx: MutationCtx, run: string) {
    const organization = await getOrganizationBySlug(
        ctx,
        TEST_ORGANIZATION_SLUG
    )

    if (!organization) {
        return
    }

    // Songs last, since lips and setlists point at them.
    for (const deleteOfRun of [
        deleteSessionsOfTestRun,
        eraseEventsOfTestRun,
        eraseChatOfTestRun,
        deleteSetlistsOfTestRun,
        deleteSongsOfTestRun,
        deleteStageKeysOfTestRun,
        deleteContactMessagesOfTestRun,
    ]) {
        await deleteOfRun(ctx, organization._id, run)
    }
}

/** Also deletes everything else of the end-to-end run the address belongs to. */
export const purge = internalMutation({
    args: { email: v.string() },
    handler: async (ctx, { email }) => {
        const address = requireTestAddress(email)
        const user = await getUserByEmail(ctx, address)
        const run = testRunOf(address)

        if (run) {
            await purgeTestRun(ctx, run)
        }

        await deleteCode(ctx, address)
        await deleteMails(ctx, address)
        await deleteInvitationsTo(ctx, address)
        await deleteAuthIdentity(ctx, address)

        if (user) {
            await deleteInvitationsBy(ctx, user._id)
            await deleteMembershipsOfUser(ctx, user._id)
            await openSlotsOfUser(ctx, user._id)
            await forgetMemberOfSenders(ctx, user._id)
            await ctx.db.delete(user._id)
        }
    },
})
