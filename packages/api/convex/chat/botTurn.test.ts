import type { BandChat, BandChatCall } from '@looney/ai'
import type { GenerationStore } from '@looney/ai'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api, internal } from '../_generated/api'
import { expectRefusal } from '../lib/test.setup'
import { NOON, seedChat } from './test.setup'

const { followBandChat } = vi.hoisted(() => ({ followBandChat: vi.fn() }))

vi.mock('@looney/ai', () => ({ followBandChat }))

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE

type Turn = {
    chat: BandChat
    perform: (call: BandChatCall) => Promise<string>
    store: GenerationStore
}

/** What the model did in each turn, and what it was told. */
let turns: { chat: BandChat; told: string[] }[]

/** Has the model make these calls in its next turn. */
function modelCalls(...calls: BandChatCall[]) {
    followBandChat.mockImplementationOnce(async ({ chat, perform }: Turn) => {
        const told: string[] = []

        turns.push({ chat, told })

        for (const call of calls) {
            told.push(
                await perform(call).catch(
                    (error: Error) => `Error: ${error.message}`
                )
            )
        }

        return 'Fertig.'
    })
}

const GROUNDS = { messages: ['m1'], reason: 'Weil Ada es sagt.' }

const setFee = (fee: string, grounds = GROUNDS): BandChatCall => ({
    tool: 'setEventFields',
    input: { event: 'e1', fee, ...grounds },
})

beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOON)
    vi.stubEnv('AI_GATEWAY_API_KEY', 'key')
    turns = []
    followBandChat.mockReset()
    followBandChat.mockImplementation(async ({ chat }: Turn) => {
        turns.push({ chat, told: [] })

        return 'Nichts zu tun.'
    })
})

afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
})

async function seedBot(mode: 'off' | 'dry-run' | 'on' = 'on') {
    const chat = await seedChat()
    const { t, organizationId, admin, member } = chat

    await chat.switchBot(mode)

    return {
        ...chat,
        read: (eventId: string) =>
            member.as.query(api.event.event.get, { organizationId, eventId }),
        activity: async () =>
            (
                await admin.as.query(api.chat.botTurn.list, {
                    organizationId,
                    paginationOpts: { numItems: 20, cursor: null },
                })
            ).page,
        verdict: () =>
            t.query(internal.event.eventLog.check, {
                organizationSlug: 'band',
            }),
    }
}

const textsOf = (turn: { chat: BandChat } | undefined) =>
    turn?.chat.fresh.map(({ text }) => text)

test('a turn waits until the conversation pauses, and reads it whole', async () => {
    const { say, pass } = await seedBot()

    await say('eins')
    await pass(40 * SECOND)
    await say('zwei')
    await pass(40 * SECOND)
    expect(turns).toEqual([])
    await pass(21 * SECOND)
    expect(turns.map(textsOf)).toEqual([['eins', 'zwei']])

    await say('drei')
    await pass(MINUTE)
    expect(textsOf(turns[1])).toEqual(['drei'])
    expect(turns[1]!.chat.earlier.map(({ text }) => text)).toEqual([
        'eins',
        'zwei',
    ])
    await pass(HOUR)
    expect(turns).toHaveLength(2)
})

test('a conversation without a pause is read after five minutes', async () => {
    const { say, pass } = await seedBot()

    for (let count = 0; count < 9; count++) {
        await say(`${count}`)
        await pass(30 * SECOND)
    }

    expect(turns).toEqual([])
    await say('9')
    await pass(31 * SECOND)
    expect(turns).toHaveLength(1)
    expect(turns[0]!.chat.fresh).toHaveLength(10)
})

test('the model is told what the band has planned, under references', async () => {
    const { organizationId, admin, member, plan, pass, post, messageOf, all } =
        await seedBot()

    await admin.as.mutation(api.organization.slotDefinition.add, {
        organizationId,
        name: 'Drums',
        today: '2027-01-15',
    })
    await plan('Past', '2027-01-14')

    const eventId = await plan('Wedding')
    const event = await member.as.query(api.event.event.get, {
        organizationId,
        eventId,
    })

    await member.as.mutation(api.event.lineupSlot.update, {
        organizationId,
        lineupSlotId: event!.lineup[0]!._id,
        userId: member.userId,
        setup: true,
    })
    await member.as.mutation(api.event.scheduleItem.add, {
        organizationId,
        eventId,
        time: '17:00',
        label: 'Soundcheck',
    })

    const first = messageOf('Wann?')

    await post([first])
    await admin.as.mutation(api.chat.chatSender.setMember, {
        organizationId,
        chatSenderId: (await all('chat_sender'))[0]!._id,
        userId: member.userId,
    })
    await post([
        messageOf('18 Uhr', {
            senderId: 'max',
            senderName: 'Max',
            quote: { ...first, text: 'Wann?' },
        }),
        messageOf('Um wieviel Uhr?', { correctsSentAt: first.sentAt }),
    ])
    await pass(MINUTE)

    expect(turns[0]!.chat).toMatchObject({
        today: 'Friday 2027-01-15',
        band: 'band',
        members: [
            { ref: 'p1', name: 'band-admin' },
            { ref: 'p2', name: 'band-member' },
        ],
        slots: ['Drums'],
        events: [
            {
                ref: 'e1',
                title: 'Wedding',
                date: 'Monday 2027-02-01',
                schedule: [{ ref: 'i1', time: '17:00', label: 'Soundcheck' }],
                lineup: [
                    {
                        slot: 'Drums',
                        member: 'p2',
                        note: '',
                        duties: ['setup'],
                    },
                ],
            },
        ],
        earlier: [],
        fresh: [
            {
                ref: 'm1',
                at: 'Friday 2027-01-15 12:00',
                sender: 'Ada',
                member: 'p2',
                text: 'Wann?',
            },
            { ref: 'm2', sender: 'Max', text: '18 Uhr', answers: 'm1' },
            { ref: 'm3', sender: 'Ada', member: 'p2', corrects: 'm1' },
        ],
    })
    expect(JSON.stringify(turns[0]!.chat)).not.toContain(eventId)
})

test('a call changes the event at once, and the log says who, why and on what grounds', async () => {
    const { t, organizationId, member, plan, say, pass, read, all, ...seeded } =
        await seedBot()
    const eventId = await plan('Wedding')

    modelCalls(setFee('800 €'), setFee('800 €'))
    await say('Gage ist 800')
    await pass(MINUTE)

    const [message] = await all('chat_message')
    const [turn] = await all('chat_bot_turn')

    expect(turns[0]!.told).toEqual([
        'Done.',
        'Nothing changed, it says so already.',
    ])
    expect(await read(eventId)).toMatchObject({ fee: '800 €' })
    expect(
        (await t.query(internal.event.eventLog.read, { eventId })).at(-1)
    ).toMatchObject({
        actor: {
            kind: 'bot',
            botTurnId: turn!._id,
            chatMessageIds: [message!._id],
            reason: GROUNDS.reason,
        },
        change: { field: 'fee', before: '', after: '800 €' },
    })
    expect(
        (
            await member.as.query(api.event.eventLog.list, {
                organizationId,
                eventId,
                paginationOpts: { numItems: 1, cursor: null },
            })
        ).page
    ).toMatchObject([
        {
            actor: {
                kind: 'bot',
                botTurnId: turn!._id,
                reason: GROUNDS.reason,
            },
        },
    ])
    expect(await seeded.activity()).toMatchObject([
        {
            isDryRun: false,
            groupName: 'Band chat',
            result: { status: 'done', words: 'Fertig.' },
            messages: [{ senderName: 'Ada', text: 'Gage ist 800' }],
            calls: [
                {
                    error: null,
                    changes: [
                        {
                            eventId,
                            eventTitle: 'Wedding',
                            change: { field: 'fee', after: '800 €' },
                        },
                    ],
                },
                { error: null, changes: [] },
            ],
        },
    ])
    expect(await seeded.verdict()).toMatchObject({ wrong: [] })
})

test('every tool does what a member could do', async () => {
    const seeded = await seedBot()
    const { organizationId, admin, member, plan, say, pass, read } = seeded

    await admin.as.mutation(api.organization.slotDefinition.add, {
        organizationId,
        name: 'Drums',
        today: '2027-01-15',
    })

    const eventId = await plan('Wedding')

    for (const label of ['A', 'B', 'C']) {
        await member.as.mutation(api.event.scheduleItem.add, {
            organizationId,
            eventId,
            time: '',
            label,
        })
    }

    modelCalls(
        {
            tool: 'addScheduleItem',
            input: {
                event: 'e1',
                time: '9',
                label: 'New',
                before: 'i2',
                ...GROUNDS,
            },
        },
        {
            tool: 'editScheduleItem',
            input: { item: 'i4', time: '10', ...GROUNDS },
        },
        {
            tool: 'moveScheduleItem',
            input: { item: 'i3', before: 'i1', ...GROUNDS },
        },
        { tool: 'removeScheduleItem', input: { item: 'i2', ...GROUNDS } },
        {
            tool: 'setLineupSlot',
            input: {
                event: 'e1',
                slot: 'Drums',
                member: 'p2',
                carryBack: true,
                ...GROUNDS,
            },
        },
        {
            tool: 'createEvent',
            input: {
                title: 'Party',
                date: '2027-03-01',
                fee: '1',
                schedule: [{ time: '18:00', label: 'Soundcheck' }],
                lineup: [{ slot: 'Drums', member: null, note: 'Tom' }],
                ...GROUNDS,
            },
        },
        {
            tool: 'setEventFields',
            input: { event: 'e2', title: 'Fest', ...GROUNDS },
        }
    )
    await say('viel')
    await pass(MINUTE)

    expect(turns[0]!.told).toEqual([
        'Done. Created schedule item "i4"',
        'Done.',
        'Done.',
        'Done.',
        'Done.',
        'Done. Created event "e2"',
        'Done.',
    ])

    const event = await read(eventId)

    expect(event!.schedule).toMatchObject([
        { label: 'C' },
        { label: 'A' },
        { time: '10', label: 'New' },
    ])
    expect(event!.lineup).toMatchObject([
        { person: { _id: member.userId }, carryBack: true },
    ])

    const [, party] = await member.as.query(api.event.event.listUpcoming, {
        organizationId,
        today: '2027-01-15',
    })

    expect(await read(party!._id)).toMatchObject({
        title: 'Fest',
        fee: '1',
        isPublic: false,
        schedule: [{ time: '18:00', label: 'Soundcheck' }],
        lineup: [{ note: 'Tom' }],
    })
    expect(await seeded.verdict()).toMatchObject({ checked: 2, wrong: [] })
})

test('a call that is refused leaves nothing behind and tells the model why', async () => {
    const { plan, say, pass, all, activity } = await seedBot()

    await plan('Wedding')

    const logged = (await all('event_change')).length

    modelCalls(
        setFee('x'.repeat(200)),
        {
            tool: 'setEventFields',
            input: { event: 'e7', fee: '1', ...GROUNDS },
        },
        {
            tool: 'setEventFields',
            input: { event: 'e1', date: '2026-02-01', ...GROUNDS },
        },
        setFee('1', { ...GROUNDS, messages: ['m9'] }),
        {
            tool: 'createEvent',
            input: {
                title: 'Party',
                date: '2027-03-01',
                schedule: [{ time: '', label: ' ' }],
                ...GROUNDS,
            },
        }
    )
    await say('hm')
    await pass(MINUTE)

    expect(turns[0]!.told).toEqual([
        'Error: TEXT_TOO_LONG: eventFee: max 120',
        'Error: There is no event "e7"',
        'Error: DATE_INVALID: this day is over',
        'Error: Name the messages that say so, a new one among them',
        'Error: TEXT_REQUIRED: scheduleItemLabel',
    ])
    expect(await all('event_change')).toHaveLength(logged)
    expect((await activity())[0]!.calls.map(({ error }) => error)).toEqual(
        turns[0]!.told.map((text) => text.replace('Error: ', ''))
    )
})

test('earlier messages alone are no grounds', async () => {
    const { plan, say, pass } = await seedBot()

    await plan('Wedding')
    await say('Gage ist 800')
    await pass(MINUTE)
    modelCalls(
        setFee('800'),
        setFee('800', { ...GROUNDS, messages: ['m1', 'm2'] })
    )
    await say('ja, stimmt')
    await pass(MINUTE)

    expect(turns[1]!.told).toEqual([
        'Error: Name the messages that say so, a new one among them',
        'Done.',
    ])
})

test('a dry run records what it would have changed and changes nothing', async () => {
    const { plan, say, pass, read, all, activity, verdict } =
        await seedBot('dry-run')
    const eventId = await plan('Wedding')
    const logged = await all('event_change')

    modelCalls(setFee('800'), setFee('x'.repeat(200)), {
        tool: 'createEvent',
        input: {
            title: 'Party',
            date: '2027-03-01',
            schedule: [{ time: '18:00', label: 'Soundcheck' }],
            ...GROUNDS,
        },
    })
    await say('Gage ist 800')
    await pass(MINUTE)

    expect(turns[0]!.told).toEqual([
        'Done.',
        'Error: TEXT_TOO_LONG: eventFee: max 120',
        'Done.',
    ])
    expect(await read(eventId)).toMatchObject({ fee: '' })
    expect(await all('event_change')).toEqual(logged)
    expect(await verdict()).toMatchObject({ checked: 1, wrong: [] })
    expect(await activity()).toMatchObject([
        {
            isDryRun: true,
            calls: [
                {
                    changes: [
                        {
                            eventId,
                            eventTitle: 'Wedding',
                            change: { field: 'fee', before: '', after: '800' },
                        },
                    ],
                },
                { error: 'TEXT_TOO_LONG: eventFee: max 120', changes: [] },
                {
                    changes: [
                        {
                            eventId: null,
                            eventTitle: 'Party',
                            change: { kind: 'created' },
                        },
                        { eventId: null, change: { kind: 'item-added' } },
                    ],
                },
            ],
        },
    ])
})

test('the bot is off at first, and starts with what is said once it is on', async () => {
    const { t, say, pass, switchBot, all, organizationId } =
        await seedBot('off')

    await say('alt')
    await pass(HOUR)
    expect(await all('chat_message')).toHaveLength(1)
    expect(turns).toEqual([])

    await switchBot('on')
    await say('neu')
    await pass(MINUTE)
    expect(turns.map(textsOf)).toEqual([['neu']])

    await say('kurz davor')
    await switchBot('off')
    await switchBot('on')
    await pass(HOUR)
    expect(turns).toHaveLength(1)

    expect(
        await t.run(async (ctx) =>
            (
                await ctx.db
                    .query('chat_bot_setting')
                    .withIndex('by_organizationId', (q) =>
                        q.eq('organizationId', organizationId)
                    )
                    .collect()
            ).map(({ mode }) => mode)
        )
    ).toEqual(['on'])
})

test('switching the bot off stops a turn that is running', async () => {
    const { plan, say, pass, switchBot, read } = await seedBot()
    const eventId = await plan('Wedding')

    followBandChat.mockImplementationOnce(async ({ chat, perform }: Turn) => {
        await switchBot('off')
        turns.push({
            chat,
            told: [await perform(setFee('1')).catch(({ message }) => message)],
        })

        return ''
    })
    await say('Gage 1')
    await pass(MINUTE)

    expect(turns[0]!.told).toEqual(['This turn is over. Stop.'])
    expect(await read(eventId)).toMatchObject({ fee: '' })
})

test('one turn at a time, and what comes in meanwhile gets the next', async () => {
    const { say, pass } = await seedBot()
    let finish = (_words: string) => {}

    followBandChat.mockImplementationOnce(({ chat }: Turn) => {
        turns.push({ chat, told: [] })

        return new Promise((resolve) => {
            finish = resolve
        })
    })
    await say('eins')
    vi.advanceTimersByTime(MINUTE)
    await vi.waitFor(() => expect(turns).toHaveLength(1))
    await say('zwei')
    vi.advanceTimersByTime(2 * MINUTE)
    await vi.advanceTimersByTimeAsync(10)
    expect(turns).toHaveLength(1)

    finish('Fertig.')
    await pass(1)
    await pass(MINUTE)
    expect(turns.map(textsOf)).toEqual([['eins'], ['zwei']])
})

test('a failed turn is tried twice more, then its messages are given up', async () => {
    const { say, pass, activity } = await seedBot()

    followBandChat.mockImplementation(async ({ chat }: Turn) => {
        turns.push({ chat, told: [] })

        return null
    })
    await say('eins')
    await pass(MINUTE)
    await pass(2 * MINUTE)
    await pass(15 * MINUTE)
    await pass(5 * HOUR)
    expect(turns.map(textsOf)).toEqual([['eins'], ['eins'], ['eins']])
    expect((await activity()).map(({ result }) => result!.status)).toEqual([
        'failed',
        'failed',
        'failed',
    ])

    await say('zwei')
    await pass(MINUTE)
    expect(textsOf(turns[3])).toEqual(['zwei'])
})

test('a failed turn that has acted is not tried again', async () => {
    const { plan, say, pass } = await seedBot()

    await plan('Wedding')
    followBandChat.mockImplementationOnce(async ({ chat, perform }: Turn) => {
        turns.push({ chat, told: [await perform(setFee('1'))] })

        return null
    })
    await say('Gage 1')
    await pass(MINUTE)
    await pass(HOUR)
    expect(turns).toHaveLength(1)
})

test('a turn whose action died is ended by the watchdog and tried again', async () => {
    const { say, pass, activity } = await seedBot()

    followBandChat.mockRejectedValueOnce(new Error('gone'))
    await say('eins')
    await pass(MINUTE)
    expect(await activity()).toMatchObject([{ result: null }])
    await pass(5 * MINUTE)
    expect(await activity()).toMatchObject([
        { result: { status: 'failed', error: 'The turn took too long' } },
    ])
    await pass(2 * MINUTE)
    expect(turns.map(textsOf)).toEqual([['eins']])
})

test('beyond the turns of a day, messages wait for the next one', async () => {
    const { say, pass } = await seedBot()

    for (let count = 0; count < 26; count++) {
        await say(`${count}`)
        await pass(MINUTE)
    }

    expect(turns).toHaveLength(25)
    await say('noch eins')
    await pass(11 * HOUR)
    expect(turns).toHaveLength(25)
    await pass(HOUR)
    expect(textsOf(turns[25])).toEqual(['25', 'noch eins'])
})

test('a turn makes fifteen calls at most', async () => {
    const { plan, say, pass, all } = await seedBot()

    await plan('Wedding')
    modelCalls(...Array.from({ length: 16 }, (_, fee) => setFee(`${fee}`)))
    await say('viel')
    await pass(MINUTE)

    expect(turns[0]!.told[15]).toBe('Error: No more calls are allowed. Stop.')
    expect(await all('chat_bot_call')).toHaveLength(15)
})

test('what a request cost is stored with its turn', async () => {
    const { say, pass, all, organizationId } = await seedBot()
    const generation = {
        harness: 'follow-band-chat',
        model: 'model',
        outcome: 'ok' as const,
        inputTokens: 10,
        outputTokens: 5,
        durationMs: 1,
        costUsd: 0.02,
    }

    followBandChat.mockImplementationOnce(async ({ store }: Turn) => {
        await store.record(generation)

        return ''
    })
    await say('eins')
    await pass(MINUTE)

    const [turn] = await all('chat_bot_turn')

    expect(await all('generation')).toMatchObject([
        { organizationId, botTurnId: turn!._id, ...generation },
    ])
})

test('only an admin of that organization sees the turns and switches the bot', async () => {
    const { organizationId, member, admin, say, pass, all } = await seedBot()

    await say('eins')
    await pass(MINUTE)

    const botTurnId = (await all('chat_bot_turn'))[0]!._id
    const { get } = api.chat.botTurn

    expect(
        await admin.as.query(get, { organizationId, botTurnId })
    ).toMatchObject({ _id: botTurnId })
    expect(
        await admin.as.query(get, { organizationId, botTurnId: 'no-id' })
    ).toBeNull()
    await expectRefusal(
        member.as.query(get, { organizationId, botTurnId }),
        'ADMIN_ONLY'
    )
    await expectRefusal(
        member.as.mutation(api.chat.chatGroup.changeBotMode, {
            organizationId,
            mode: 'off',
        }),
        'ADMIN_ONLY'
    )
})
