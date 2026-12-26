import { testIdentityEmail } from '@looney/domain/identity'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { components, internal } from '../_generated/api'
import type { Id } from '../_generated/dataModel'
import type { MutationCtx } from '../_generated/server'
import { createTest, seedOrganization, type Test } from '../lib/test.setup'
import { getUserByEmail } from './userModel'

const SECRET = 'secret'
const EMAIL = testIdentityEmail('test')
const REAL_EMAIL = 'ada@band.test'

const ROUTES = ['/e2e/otp', '/e2e/mail', '/e2e/role', '/e2e/purge']

const { recordCode, takeCode, recordMail, latestMail, grantRole, purge } =
    internal.identity.testIdentity

function post(t: Test, path: string, secret: string, email = EMAIL) {
    return t.fetch(path, {
        method: 'POST',
        headers: { 'x-e2e-secret': secret },
        body: JSON.stringify({ email }),
    })
}

beforeEach(() => {
    vi.stubEnv('E2E_SECRET', SECRET)
})

afterEach(() => {
    vi.unstubAllEnvs()
})

test('nothing here acts on the address of a real person', async () => {
    const t = createTest()

    await seedOrganization(t, 'looneytunez')

    const refusal = /not a test identity/

    await expect(
        t.mutation(recordCode, { email: REAL_EMAIL, code: '1' })
    ).rejects.toThrow(refusal)
    await expect(t.mutation(takeCode, { email: REAL_EMAIL })).rejects.toThrow(
        refusal
    )
    await expect(
        t.mutation(grantRole, { email: REAL_EMAIL, role: 'admin' })
    ).rejects.toThrow(refusal)
    await expect(
        t.mutation(recordMail, { to: REAL_EMAIL, subject: '', text: '' })
    ).rejects.toThrow(refusal)
    await expect(t.query(latestMail, { email: REAL_EMAIL })).rejects.toThrow(
        refusal
    )
    await expect(t.mutation(purge, { email: REAL_EMAIL })).rejects.toThrow(
        refusal
    )
})

describe('the routes', () => {
    test('hand out the latest code once', async () => {
        const t = createTest()

        await t.mutation(recordCode, { email: EMAIL, code: '111111' })
        await t.mutation(recordCode, { email: EMAIL, code: '222222' })

        const take = async () =>
            (await post(t, '/e2e/otp', SECRET)).json() as Promise<unknown>

        expect(await take()).toEqual({ code: '222222' })
        expect(await take()).toEqual({ code: null })
    })

    test.each(ROUTES)('%s is not found without the secret', async (path) => {
        const t = createTest()

        expect((await post(t, path, 'wrong!')).status).toBe(404)

        vi.stubEnv('E2E_SECRET', '')

        expect((await post(t, path, '')).status).toBe(404)
    })

    test.each(ROUTES)('%s declines a real address', async (path) => {
        const response = await post(createTest(), path, SECRET, REAL_EMAIL)

        expect(response.status).toBe(400)
    })
})

test('a purge removes the person and leaves the organization with its others', async () => {
    const t = createTest()
    const { organizationId, admin } = await seedOrganization(t, 'looneytunez')

    await t.mutation(grantRole, { email: EMAIL, role: 'member' })
    await t.mutation(recordCode, { email: EMAIL, code: '111111' })
    await t.mutation(recordMail, { to: EMAIL, subject: 'Hi', text: 'Ada' })
    await t.run(async (ctx) => {
        const person = await getUserByEmail(ctx, EMAIL)
        const invitation = {
            organizationId,
            secret: 'secret',
            expiresAt: 0,
            status: 'pending',
        } as const

        await ctx.db.insert('membership_invitation', {
            ...invitation,
            email: REAL_EMAIL,
            invitedByUserId: person!._id,
        })
        await ctx.db.insert('membership_invitation', {
            ...invitation,
            email: EMAIL,
            invitedByUserId: admin.userId,
        })
        await ctx.db.insert('event_lineup_slot', {
            organizationId,
            eventId: await ctx.db.insert('event', {
                organizationId,
                title: 'Wedding',
                date: '2027-02-01',
                location: '',
                locationUrl: '',
                link: '',
                contactPerson: '',
                fee: '',
                description: '',
                isPublic: false,
                publicNote: '',
            }),
            slotDefinitionId: await ctx.db.insert('slot_definition', {
                organizationId,
                name: 'Drums',
                position: 0,
            }),
            userId: person!._id,
            note: '',
            carryThere: false,
            setup: false,
            carryBack: false,
        })
    })
    await t.run((ctx) =>
        ctx.runMutation(components.betterAuth.adapter.create, {
            input: {
                model: 'user',
                data: {
                    email: EMAIL,
                    name: '',
                    emailVerified: true,
                    createdAt: 0,
                    updatedAt: 0,
                },
            },
        })
    )

    expect((await post(t, '/e2e/purge', SECRET)).status).toBe(204)

    const left = await t.run(async (ctx) => ({
        organizations: await ctx.db.query('organization').collect(),
        users: await ctx.db.query('user').collect(),
        memberships: await ctx.db.query('membership').collect(),
        codes: await ctx.db.query('test_identity_code').collect(),
        mails: await ctx.db.query('test_identity_mail').collect(),
        invitations: await ctx.db.query('membership_invitation').collect(),
        slots: await ctx.db.query('event_lineup_slot').collect(),
        authUsers: await ctx.runQuery(components.betterAuth.adapter.findMany, {
            model: 'user',
            paginationOpts: { numItems: 10, cursor: null },
        }),
    }))

    expect(left.organizations).toHaveLength(1)
    expect(left.users.map(({ email }) => email)).not.toContain(EMAIL)
    expect(left.memberships).toHaveLength(2)
    expect(left.codes).toEqual([])
    expect(left.mails).toEqual([])
    expect(left.invitations).toEqual([])
    expect(left.slots.map(({ userId }) => userId)).toEqual([undefined])
    expect(left.authUsers.page).toEqual([])
})

test('a role is granted in the test organization alone', async () => {
    const t = createTest()
    await seedOrganization(t, 'looneytunez')

    const testBand = await seedOrganization(t, 'test-band')

    await t.fetch('/e2e/role', {
        method: 'POST',
        headers: { 'x-e2e-secret': SECRET },
        body: JSON.stringify({
            email: EMAIL,
            role: 'admin',
            organizationSlug: 'looneytunez',
        }),
    })

    const memberships = await t.run(async (ctx) => {
        const person = await getUserByEmail(ctx, EMAIL)

        return ctx.db
            .query('membership')
            .withIndex('by_userId', (q) => q.eq('userId', person!._id))
            .collect()
    })

    expect(memberships.map(({ organizationId }) => organizationId)).toEqual([
        testBand.organizationId,
    ])
})

test('a purge takes what the run created, in the test organization alone', async () => {
    const t = createTest()
    const run = 'run-1a2b3c4d'
    const runEmail = testIdentityEmail(`${run}.admin`)
    const names = [`Gig ${run}`, 'Gig run-9z9z9z9z', 'Gig']

    for (const slug of ['test-band', 'looneytunez']) {
        const { organizationId } = await seedOrganization(t, slug)

        await t.run(async (ctx) => {
            for (const name of names) {
                await seedNamed(ctx, organizationId, name)
            }
            for (const email of [runEmail, REAL_EMAIL]) {
                await ctx.db.insert('contact_message', {
                    organizationId,
                    name: 'Ada',
                    email,
                    message: run,
                    delivery: { status: 'pending' },
                })
            }
        })
    }

    await t.mutation(purge, { email: runEmail })

    const counts = await t.run(async (ctx) =>
        Object.fromEntries(
            await Promise.all(
                RUN_TABLES.map(
                    async (table) =>
                        [
                            table,
                            (await ctx.db.query(table).collect()).length,
                        ] as const
                )
            )
        )
    )

    // Of each table one row of six is gone, and one message of four.
    expect(counts).toEqual({
        ...Object.fromEntries(RUN_TABLES.map((table) => [table, 5])),
        contact_message: 3,
    })
})

const RUN_TABLES = [
    'song',
    'setlist',
    'setlist_song',
    'event',
    'event_schedule_item',
    'event_change',
    'chat_ingest_secret',
    'chat_group',
    'chat_message',
    'chat_sender',
    'chat_bot_turn',
    'chat_bot_call',
    'generation',
    'session',
    'session_digest',
    'guest',
    'lip',
    'stage_key',
    'contact_message',
] as const

async function seedNamed(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    name: string
) {
    const songId = await ctx.db.insert('song', {
        organizationId,
        artist: 'Queen',
        title: name,
        genre: 'Rock',
        lyrics: '',
        isFavorite: false,
    })
    const setlistId = await ctx.db.insert('setlist', {
        organizationId,
        title: name,
        publicId: name,
        isPublic: true,
    })
    const eventId = await ctx.db.insert('event', {
        organizationId,
        title: name,
        date: '2027-02-01',
        location: '',
        locationUrl: '',
        link: '',
        contactPerson: '',
        fee: '',
        description: '',
        isPublic: false,
        publicNote: '',
    })
    const chatGroupId = await ctx.db.insert('chat_group', {
        organizationId,
        source: 'signal',
        externalId: name,
        name,
        lastMessageAt: 0,
    })
    const chatMessageId = await ctx.db.insert('chat_message', {
        organizationId,
        chatGroupId,
        source: 'signal',
        externalKey: name,
        senderId: name,
        senderName: name,
        sentAt: 0,
        receivedAt: 0,
        text: 'Hello',
        attachments: [],
    })
    const botTurnId = await ctx.db.insert('chat_bot_turn', {
        organizationId,
        chatGroupId,
        isDryRun: false,
        attempt: 1,
        chatMessageIds: [chatMessageId],
        earlierMessageIds: [],
    })

    await ctx.db.insert('chat_ingest_secret', {
        organizationId,
        name,
        secretHash: name,
    })
    await ctx.db.insert('chat_sender', {
        organizationId,
        source: 'signal',
        externalId: name,
        name,
    })
    await ctx.db.insert('chat_bot_call', {
        organizationId,
        botTurnId,
        tool: 'removeScheduleItem',
        input: '{}',
        chatMessageIds: [chatMessageId],
        reason: '',
        outcome: { kind: 'refused', error: 'NOT_FOUND' },
    })
    await ctx.db.insert('generation', {
        organizationId,
        botTurnId,
        harness: '',
        model: '',
        outcome: 'ok',
        inputTokens: 0,
        outputTokens: 0,
        durationMs: 0,
    })
    await ctx.db.insert('event_change', {
        organizationId,
        eventId,
        at: 0,
        actor: { kind: 'system', reason: 'baseline' },
        change: { kind: 'cancelled' },
    })

    const sessionId = await ctx.db.insert('session', {
        organizationId,
        title: name,
        setlistId,
        eventId,
        joinCode: name,
        startsAt: 0,
        endedAt: 1,
        hideFavorites: false,
    })
    const tally = { sung: 0, noShow: 0, notCalled: 0, withdrawn: 0 }

    await ctx.db.insert('setlist_song', {
        organizationId,
        setlistId,
        songId,
        position: 0,
    })
    await ctx.db.insert('event_schedule_item', {
        organizationId,
        eventId,
        position: 0,
        time: '',
        label: 'Arrive',
    })
    await ctx.db.insert('session_digest', {
        organizationId,
        sessionId,
        startsAt: 0,
        lips: tally,
        waits: { count: 0, totalMs: 0, longestMs: 0 },
        signUpsByHalfHour: [],
        guests: null,
        songs: [],
    })
    await ctx.db.insert('lip', {
        organizationId,
        sessionId,
        songId,
        guestId: await ctx.db.insert('guest', {
            organizationId,
            sessionId,
            tokenHash: name,
            feedback: '',
        }),
        singerName: 'Ada',
        status: 'sung',
        position: 0,
        isDemo: false,
        createdAt: 0,
    })
    await ctx.db.insert('stage_key', { organizationId, name, keyHash: name })
}
