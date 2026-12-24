import { testIdentityEmail } from '@looney/domain/identity'
import { invitationExpiryFrom } from '@looney/domain/organization'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api, internal } from '../_generated/api'
import {
    createTest,
    expectRefusal,
    seedOrganization,
    seedUser,
    type Test,
} from '../lib/test.setup'

const { listPending, create, resend, revoke, bySecret, accept } =
    api.organization.membershipInvitation

const ADA = 'ada@band.test'
const NOW = Date.UTC(2026, 0, 1)

beforeEach(() => {
    vi.useFakeTimers({ now: NOW })
})

afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
})

const readInvitations = (t: Test) =>
    t.run((ctx) => ctx.db.query('membership_invitation').collect())

const readMails = (t: Test) =>
    t.run((ctx) => ctx.db.system.query('_scheduled_functions').collect())

async function seedInvitation(t: Test) {
    const organization = await seedOrganization(t)
    const { organizationId, admin } = organization

    await admin.as.mutation(create, { organizationId, email: ' Ada@band.test' })
    const [invitation] = await readInvitations(t)

    return { ...organization, invitation: invitation! }
}

test('the invited address joins as a member, once', async () => {
    const t = createTest()
    const { organizationId, admin, invitation } = await seedInvitation(t)
    const { secret } = invitation
    const ada = await seedUser(t, 'ada')

    expect(await t.query(bySecret, { secret })).toEqual({
        status: 'pending',
        organizationName: 'band',
        email: ADA,
        expiresAt: invitation.expiresAt,
    })

    const joined = { organizationSlug: 'band' }

    expect(await ada.as.mutation(accept, { secret })).toEqual(joined)
    expect(await ada.as.mutation(accept, { secret })).toEqual(joined)

    expect(await t.query(bySecret, { secret })).toEqual({ status: 'accepted' })
    expect(await admin.as.query(listPending, { organizationId })).toEqual([])
    expect(
        await ada.as.query(api.organization.membership.list, { organizationId })
    ).toContainEqual(
        expect.objectContaining({
            role: 'member',
            user: expect.objectContaining({ email: ADA }),
        })
    )
    expect(
        await ada.as.query(api.organization.membership.list, { organizationId })
    ).toHaveLength(3)
})

test('the link alone lets nobody in', async () => {
    const t = createTest()
    const { invitation } = await seedInvitation(t)
    const { secret } = invitation
    const { as: bob } = await seedUser(t, 'bob')

    await expectRefusal(t.mutation(accept, { secret }), 'NOT_SIGNED_IN')
    await expectRefusal(
        bob.mutation(accept, { secret }),
        'INVITATION_WRONG_ADDRESS'
    )
    expect(await readInvitations(t)).toMatchObject([{ status: 'pending' }])
})

test('an accepted invitation does not bring a removed member back', async () => {
    const t = createTest()
    const { organizationId, admin, invitation } = await seedInvitation(t)
    const { secret } = invitation
    const ada = await seedUser(t, 'ada')

    await ada.as.mutation(accept, { secret })
    await admin.as.mutation(api.organization.membership.remove, {
        organizationId,
        userId: ada.userId,
    })

    await expectRefusal(ada.as.mutation(accept, { secret }), 'NOT_FOUND')
})

test('accepting leaves the role of a standing membership alone', async () => {
    const t = createTest()
    const { organizationId, invitation } = await seedInvitation(t)
    const ada = await seedUser(t, 'ada')

    await t.run((ctx) =>
        ctx.db.insert('membership', {
            organizationId,
            userId: ada.userId,
            role: 'admin',
        })
    )
    await ada.as.mutation(accept, { secret: invitation.secret })

    expect(await ada.as.query(api.identity.user.me)).toMatchObject({
        memberships: [{ role: 'admin' }],
    })
})

test('a revoked invitation looks like one that never existed', async () => {
    const t = createTest()
    const { organizationId, admin, invitation } = await seedInvitation(t)
    const { secret, _id: invitationId } = invitation
    const { as: ada } = await seedUser(t, 'ada')

    await admin.as.mutation(revoke, { organizationId, invitationId })

    expect(await t.query(bySecret, { secret })).toBeNull()
    expect(await t.query(bySecret, { secret: 'unknown' })).toBeNull()
    await expectRefusal(ada.mutation(accept, { secret }), 'NOT_FOUND')
    await expectRefusal(
        ada.mutation(accept, { secret: 'unknown' }),
        'NOT_FOUND'
    )
    await expectRefusal(
        admin.as.mutation(resend, { organizationId, invitationId }),
        'NOT_FOUND'
    )

    await admin.as.mutation(create, { organizationId, email: ADA })
    expect(await admin.as.query(listPending, { organizationId })).toHaveLength(
        1
    )
})

test('an expired invitation is refused until it is sent again, with the same secret', async () => {
    const t = createTest()
    const { organizationId, admin, invitation } = await seedInvitation(t)
    const { secret, expiresAt, _id: invitationId } = invitation
    const { as: ada } = await seedUser(t, 'ada')

    vi.setSystemTime(expiresAt)
    await expectRefusal(ada.mutation(accept, { secret }), 'INVITATION_EXPIRED')

    await admin.as.mutation(resend, { organizationId, invitationId })
    expect(await readInvitations(t)).toMatchObject([
        { secret, expiresAt: invitationExpiryFrom(expiresAt) },
    ])
    await ada.mutation(accept, { secret })
})

test('inviting an address again renews an expired invitation and refuses a standing one', async () => {
    const t = createTest()
    const { organizationId, admin, invitation } = await seedInvitation(t)
    const again = () =>
        admin.as.mutation(create, { organizationId, email: 'ADA@band.test' })

    await expectRefusal(again(), 'ALREADY_INVITED')

    vi.setSystemTime(invitation.expiresAt)
    await again()
    expect(await readInvitations(t)).toMatchObject([
        { _id: invitation._id, secret: invitation.secret, status: 'pending' },
    ])
})

test('refuses an address that is none or belongs to a member', async () => {
    const t = createTest()
    const { organizationId, admin } = await seedOrganization(t)
    const invite = (email: string) =>
        admin.as.mutation(create, { organizationId, email })

    await expectRefusal(invite('ada'), 'EMAIL_INVALID')
    await expectRefusal(invite('band-member@band.test'), 'ALREADY_MEMBER')
    expect(await readMails(t)).toEqual([])
})

test('only an admin of that organization handles invitations', async () => {
    const t = createTest()
    const { organizationId, member, invitation } = await seedInvitation(t)
    const other = await seedOrganization(t, 'other')

    await expectRefusal(
        member.as.query(listPending, { organizationId }),
        'ADMIN_ONLY'
    )
    await expectRefusal(
        member.as.mutation(create, { organizationId, email: ADA }),
        'ADMIN_ONLY'
    )

    const foreign = {
        organizationId: other.organizationId,
        invitationId: invitation._id,
    }

    await expectRefusal(other.admin.as.mutation(resend, foreign), 'NOT_FOUND')
    await expectRefusal(other.admin.as.mutation(revoke, foreign), 'NOT_FOUND')
})

test('an organization sends a bounded number of invitation mails', async () => {
    const t = createTest()
    const { organizationId, admin, invitation } = await seedInvitation(t)
    const again = () =>
        admin.as.mutation(resend, {
            organizationId,
            invitationId: invitation._id,
        })

    for (let sent = 1; sent < 20; sent++) {
        await again()
    }

    await expectRefusal(again(), 'RATE_LIMITED')
    expect(await readMails(t)).toHaveLength(20)
})

test('the mail to a test identity is kept and carries the link', async () => {
    vi.stubEnv('E2E_SECRET', 'secret')
    const t = createTest()
    const { organizationId, admin } = await seedOrganization(t)
    const email = testIdentityEmail('invited')

    await admin.as.mutation(create, { organizationId, email })
    await t.finishAllScheduledFunctions(vi.runAllTimers)

    const [invitation] = await readInvitations(t)
    const mail = await t.query(internal.identity.testIdentity.latestMail, {
        email,
    })

    expect(mail).toMatchObject({ subject: 'Join band on Looney' })
    expect(mail!.text).toContain(
        `http://localhost:3000/invitation/${invitation!.secret}`
    )
    expect(mail!.text).toContain('band-admin invited you')
})
