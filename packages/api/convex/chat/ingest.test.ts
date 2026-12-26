import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api } from '../_generated/api'
import { createTest, expectRefusal, seedOrganization } from '../lib/test.setup'
import { GROUP, NOON, seedChat } from './test.setup'

vi.mock('@looney/ai', () => ({ followBandChat: vi.fn() }))

beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOON)
})

afterEach(() => vi.useRealTimers())

test('stores the messages of a linked group once, however often they come', async () => {
    const { post, messageOf, all } = await seedChat()
    const messages = [
        messageOf('Soundcheck um 18 Uhr', {
            quote: { senderId: 'max', sentAt: 1, text: 'Wann?' },
            attachments: [
                { contentType: 'image/jpeg', name: 'plan.jpg', size: 9 },
            ],
        }),
        messageOf('ok', { correctsSentAt: 5 }),
    ]

    expect(await (await post(messages)).json()).toEqual({
        stored: 2,
        known: 0,
        ignored: 0,
    })
    expect(await (await post([...messages, messageOf('neu')])).json()).toEqual({
        stored: 1,
        known: 2,
        ignored: 0,
    })
    expect(await all('chat_message')).toMatchObject([
        {
            text: 'Soundcheck um 18 Uhr',
            senderId: 'ada-uuid',
            senderName: 'Ada',
            sentAt: messages[0]!.sentAt,
            receivedAt: expect.any(Number),
            quote: { senderId: 'max', sentAt: 1, text: 'Wann?' },
            attachments: [{ name: 'plan.jpg' }],
        },
        { text: 'ok', correctsSentAt: 5 },
        { text: 'neu' },
    ])
})

test('of a group nobody has linked only the name is kept', async () => {
    const { organizationId, admin, post, messageOf, all } = await seedChat()
    const list = () =>
        admin.as.query(api.chat.chatGroup.list, { organizationId })
    const family = { groupId: 'other', groupName: 'Family' }

    expect(await (await post([messageOf('private', family)])).json()).toEqual({
        stored: 0,
        known: 0,
        ignored: 1,
    })
    expect(await all('chat_message')).toEqual([])
    expect(await all('chat_sender')).toEqual([])
    expect(await list()).toMatchObject([
        { name: 'Family', isLinked: false },
        { name: 'Band chat', isLinked: true },
    ])

    const [group] = await list()
    const ids = { organizationId, chatGroupId: group!._id }

    await admin.as.mutation(api.chat.chatGroup.link, ids)
    await post([messageOf('now', family)])
    await admin.as.mutation(api.chat.chatGroup.unlink, ids)
    await post([messageOf('no more', family)])
    expect((await all('chat_message')).map(({ text }) => text)).toEqual(['now'])
})

test('turns down what has no valid secret', async () => {
    const { t, organizationId, admin, post, messageOf, all } = await seedChat()
    const messages = [messageOf('Hello')]

    expect((await post(messages, { bearer: 'wrong' })).status).toBe(401)
    expect(
        (await t.fetch('/chat/ingest', { method: 'POST', body: '{}' })).status
    ).toBe(401)

    const [secret] = await admin.as.query(api.chat.ingestSecret.list, {
        organizationId,
    })
    const ids = { organizationId, ingestSecretId: secret!._id }

    expect(secret).toMatchObject({
        name: 'Server',
        lastUsedAt: expect.any(Number),
    })
    await admin.as.mutation(api.chat.ingestSecret.revoke, ids)
    expect((await post(messages)).status).toBe(401)
    expect(await all('chat_message')).toEqual([])
    await expectRefusal(
        admin.as.mutation(api.chat.ingestSecret.revoke, ids),
        'NOT_FOUND'
    )
})

test('turns down what is malformed, too large or too much', async () => {
    const { post, messageOf, all } = await seedChat()
    const message = messageOf('Hello')

    expect((await post([{ ...message, sentAt: -1 }])).status).toBe(400)
    expect((await post(Array(51).fill(message))).status).toBe(400)
    expect(
        (await post([message], { body: { filler: 'x'.repeat(600_000) } }))
            .status
    ).toBe(413)
    expect(await all('chat_message')).toEqual([])

    const statuses = []

    for (let batch = 0; batch < 61; batch++) {
        statuses.push((await post([message])).status)
    }

    expect(statuses.slice(0, 59).every((status) => status === 200)).toBe(true)
    expect(statuses.at(-1)).toBe(429)
})

test('a secret is stored as a hash and reaches its organization alone', async () => {
    const t = createTest()
    const band = await seedChat(t)
    const other = await seedOrganization(t, 'other')
    const rows = await t.run((ctx) =>
        ctx.db.query('chat_ingest_secret').collect()
    )

    expect(JSON.stringify(rows)).not.toContain(band.secret)
    await band.say('Hello')

    const theirs = { organizationId: other.organizationId }

    expect(await other.admin.as.query(api.chat.chatGroup.list, theirs)).toEqual(
        []
    )
    expect(
        await other.admin.as.query(api.chat.chatSender.list, theirs)
    ).toEqual([])

    for (const act of [
        other.admin.as.mutation(api.chat.chatGroup.unlink, {
            ...theirs,
            chatGroupId: band.chatGroupId,
        }),
        other.admin.as.mutation(api.chat.ingestSecret.revoke, {
            ...theirs,
            ingestSecretId: rows[0]!._id,
        }),
        other.admin.as.mutation(api.chat.chatSender.setMember, {
            ...theirs,
            chatSenderId: (await band.all('chat_sender'))[0]!._id,
            userId: null,
        }),
    ]) {
        await expectRefusal(act, 'NOT_FOUND')
    }
})

test('a sender is linked to a member by an admin, with a suggestion by name', async () => {
    const { t, organizationId, admin, member, post, messageOf } =
        await seedChat()
    const list = () =>
        admin.as.query(api.chat.chatSender.list, { organizationId })

    await post([
        messageOf('a', { senderId: '1', senderName: 'band-member' }),
        messageOf('b', { senderId: '2', senderName: '' }),
    ])
    expect(await list()).toMatchObject([
        { name: '2', userId: null, suggestedUserId: null },
        { name: 'band-member', userId: null, suggestedUserId: member.userId },
    ])

    const [, sender] = await list()
    const link = (userId: typeof member.userId | null) =>
        admin.as.mutation(api.chat.chatSender.setMember, {
            organizationId,
            chatSenderId: sender!._id,
            userId,
        })
    const stranger = await seedOrganization(t, 'other')

    await expectRefusal(link(stranger.member.userId), 'NOT_A_MEMBER')
    await link(member.userId)
    await post([messageOf('c', { senderId: '1', senderName: 'New name' })])
    expect((await list())[1]).toMatchObject({
        name: 'New name',
        userId: member.userId,
        suggestedUserId: null,
    })
})

test('the name of a group follows the chat', async () => {
    const { organizationId, admin, post, messageOf } = await seedChat()

    await post([messageOf('x', { groupId: GROUP, groupName: 'Renamed' })])
    expect(
        await admin.as.query(api.chat.chatGroup.list, { organizationId })
    ).toMatchObject([{ name: 'Renamed' }])
})
