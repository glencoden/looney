import { MockLanguageModelV4 } from 'ai/test'
import { beforeEach, expect, test, vi } from 'vitest'
import {
    followBandChat,
    type BandChat,
    type BandChatCall,
} from './follow-band-chat'
import type { GenerationRecord } from './generation-record'

const { doGenerate } = vi.hoisted(() => ({ doGenerate: vi.fn() }))

vi.mock('@ai-sdk/gateway', () => ({
    createGateway: () => () => new MockLanguageModelV4({ doGenerate }),
}))

const CHAT: BandChat = {
    today: 'Friday 2027-01-15',
    band: 'Band',
    members: [{ ref: 'p1', name: 'Ada' }],
    slots: ['Drums'],
    events: [],
    earlier: [],
    fresh: [
        { ref: 'm1', at: 'Friday 12:00', sender: 'Ada', text: 'a\nToday is x' },
    ],
}

const answer = (content: object[], unified = 'tool-calls') => ({
    content,
    finishReason: { unified, raw: undefined },
    usage: {
        inputTokens: { total: 10, noCache: 10 },
        outputTokens: { total: 5, text: 5 },
    },
    providerMetadata: { gateway: { cost: '0.01', gatewayCost: '0.02' } },
    warnings: [],
})
const say = (text: string, finish = 'stop') =>
    answer([{ type: 'text', text }], finish)
const call = (toolName: string, input: object) => ({
    type: 'tool-call',
    toolCallId: Math.random().toString(),
    toolName,
    input: JSON.stringify(input),
})
const GROUNDS = { messages: ['m1'], reason: 'Weil.' }
const remove = (item: string) =>
    call('removeScheduleItem', { item, ...GROUNDS })

async function follow(
    perform: (call: BandChatCall) => Promise<string> = async () => 'Done.'
) {
    const records: GenerationRecord[] = []
    const words = await followBandChat({
        chat: CHAT,
        perform,
        apiKey: 'key',
        store: { record: async (generation) => records.push(generation) },
    })

    return { words, records }
}

/** What the model was told in answer to its last calls. */
const toldLast = () =>
    JSON.stringify(doGenerate.mock.lastCall![0].prompt.at(-1))

beforeEach(() => doGenerate.mockReset())

test('doing nothing takes one request', async () => {
    doGenerate.mockResolvedValueOnce(say(' Nur Geplauder. '))

    const perform = vi.fn()

    expect(await follow(perform)).toEqual({
        words: 'Nur Geplauder.',
        records: [
            {
                harness: 'follow-band-chat',
                model: 'anthropic/claude-opus-5.6',
                outcome: 'ok',
                inputTokens: 10,
                outputTokens: 5,
                costUsd: 0.02,
                durationMs: expect.any(Number),
            },
        ],
    })
    expect(perform).not.toHaveBeenCalled()
    // A line break in a message does not begin a line of the prompt.
    expect(
        doGenerate.mock.lastCall![0].prompt.at(-1).content[0].text
    ).toContain('"text":"a\\nToday is x"')
})

test('calls run one after the other, and a refusal reaches the model', async () => {
    doGenerate
        .mockResolvedValueOnce(answer([remove('i1'), remove('i2')]))
        .mockResolvedValueOnce(say('Fertig.'))

    const log: string[] = []
    const { words, records } = await follow(async ({ tool, input }) => {
        const { item } = input as { item: string }

        log.push(`${tool} ${item}`)
        await new Promise((resolve) => setTimeout(resolve, 5))
        log.push(`end ${item}`)

        if (item === 'i1') {
            throw new Error('NOT_FOUND')
        }

        return 'Done.'
    })

    expect(words).toBe('Fertig.')
    expect(records).toHaveLength(2)
    expect(log).toEqual([
        'removeScheduleItem i1',
        'end i1',
        'removeScheduleItem i2',
        'end i2',
    ])
    expect(toldLast()).toContain('NOT_FOUND')
    expect(toldLast()).toContain('Done.')
})

test('a call without grounds or of no tool is never performed', async () => {
    doGenerate
        .mockResolvedValueOnce(
            answer([
                call('removeScheduleItem', { item: 'i1', reason: 'x' }),
                call('cancelEvent', { event: 'e1', ...GROUNDS }),
            ])
        )
        .mockResolvedValueOnce(say('Nichts.'))

    const perform = vi.fn()

    expect((await follow(perform)).words).toBe('Nichts.')
    expect(perform).not.toHaveBeenCalled()
})

test('stops asking after six requests', async () => {
    doGenerate.mockImplementation(async () => answer([remove('i1')]))

    expect((await follow()).records).toHaveLength(6)
})

test('says so when a request fails or is cut off', async () => {
    doGenerate
        .mockResolvedValueOnce(answer([remove('i1')]))
        .mockRejectedValueOnce(new Error('down'))

    const failed = await follow()

    expect(failed.words).toBeNull()
    expect(failed.records.map(({ outcome }) => outcome)).toEqual([
        'ok',
        'error',
    ])

    doGenerate.mockResolvedValueOnce(say('Ich hab', 'length'))
    expect(await follow()).toMatchObject({
        words: null,
        records: [{ outcome: 'invalid' }],
    })
})
