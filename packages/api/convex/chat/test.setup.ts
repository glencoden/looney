import type { IncomingChatMessage } from '@looney/domain/chat'
import { vi } from 'vitest'
import { api } from '../_generated/api'
import type { Doc } from '../_generated/dataModel'
import { createTest, seedOrganization, type Test } from '../lib/test.setup'

/** Noon in Berlin. The clock is a fake one. */
export const NOON = Date.parse('2027-01-15T11:00:00Z')

export const GROUP = 'group-1'

/** An organization whose group is linked, and who writes in it. */
export async function seedChat(t: Test = createTest(), slug = 'band') {
    const band = await seedOrganization(t, slug)
    const { organizationId, admin, member } = band
    const secret = await admin.as.mutation(api.chat.ingestSecret.create, {
        organizationId,
        name: 'Server',
    })
    let sentAt = NOON

    const messageOf = (
        text: string,
        change: Partial<IncomingChatMessage> = {}
    ): IncomingChatMessage => ({
        groupId: GROUP,
        groupName: 'Band chat',
        senderId: 'ada-uuid',
        senderName: 'Ada',
        sentAt: (sentAt += 1000),
        text,
        quote: null,
        correctsSentAt: null,
        attachments: [],
        ...change,
    })
    const post = (
        messages: IncomingChatMessage[],
        { bearer = secret, body = {} as object } = {}
    ) =>
        t.fetch('/chat/ingest', {
            method: 'POST',
            headers: { authorization: `Bearer ${bearer}` },
            body: JSON.stringify({ source: 'signal', messages, ...body }),
        })
    const all = async <
        Table extends
            | 'chat_message'
            | 'chat_bot_turn'
            | 'chat_bot_call'
            | 'chat_sender'
            | 'event_change'
            | 'generation',
    >(
        table: Table
    ) => (await t.run((ctx) => ctx.db.query(table).collect())) as Doc<Table>[]

    await post([messageOf('Before the group was linked')])

    const [group] = await admin.as.query(api.chat.chatGroup.list, {
        organizationId,
    })

    await admin.as.mutation(api.chat.chatGroup.link, {
        organizationId,
        chatGroupId: group!._id,
    })

    return {
        ...band,
        t,
        secret,
        chatGroupId: group!._id,
        messageOf,
        post,
        all,
        say: async (...texts: string[]) => {
            const response = await post(texts.map((text) => messageOf(text)))

            return response.json() as Promise<object>
        },
        switchBot: (mode: 'off' | 'dry-run' | 'on') =>
            admin.as.mutation(api.chat.chatGroup.changeBotMode, {
                organizationId,
                mode,
            }),
        plan: (title: string, date = '2027-02-01') =>
            member.as.mutation(api.event.event.create, {
                organizationId,
                title,
                date,
                location: '',
            }),
        /** Lets time go by, with all that was scheduled for it. */
        pass: async (ms: number) => {
            await vi.advanceTimersByTimeAsync(ms)

            // One scheduled function starts the next: claim, run, settle.
            for (let step = 0; step < 4; step++) {
                await t.finishInProgressScheduledFunctions()
                await vi.advanceTimersByTimeAsync(1)
            }
        },
    }
}
