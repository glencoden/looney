import { beforeEach, expect, test, vi } from 'vitest'
import type { GenerationRecord } from './generation-record'
import { hyphenateLyrics } from './hyphenate-lyrics'

const { generateText } = vi.hoisted(() => ({ generateText: vi.fn() }))

vi.mock('ai', async (importOriginal) => ({
    ...(await importOriginal<typeof import('ai')>()),
    generateText,
}))

const usage = { inputTokens: 10, outputTokens: 5 }
const answer = (...words: string[]) => ({ output: { words }, usage })

async function run(lyrics: string) {
    const records: GenerationRecord[] = []
    const splits = await hyphenateLyrics({
        lyrics,
        apiKey: 'key',
        store: { record: async (generation) => records.push(generation) },
    })

    return { splits, outcomes: records.map(({ outcome }) => outcome), records }
}

beforeEach(() => generateText.mockReset())

test('returns the split words and records the generation', async () => {
    generateText.mockResolvedValueOnce(answer('sing-ing', 'the'))

    const { splits, records } = await run('singing the')

    expect(splits).toEqual(['sing\u2027ing'])
    expect(records).toMatchObject([{ outcome: 'ok', ...usage }])
})

test('asks once more after an answer that altered a word', async () => {
    generateText
        .mockResolvedValueOnce(answer('sin-gin'))
        .mockResolvedValueOnce(answer('sing-ing'))

    expect(await run('singing')).toMatchObject({
        splits: ['sing\u2027ing'],
        outcomes: ['invalid', 'ok'],
    })
})

test('refuses an answer that adds a pause, and never shows the model one', async () => {
    generateText
        .mockResolvedValueOnce(answer('sing○ing'))
        .mockResolvedValueOnce(answer('sing-ing○'))

    expect(await run('singing ○ a○long')).toMatchObject({
        splits: null,
        outcomes: ['invalid', 'invalid'],
    })
    expect(generateText.mock.calls[0]![0].prompt).not.toContain('○')
})

test('gives up after two failures, and records both', async () => {
    generateText
        .mockRejectedValueOnce(new Error('down'))
        .mockResolvedValueOnce(answer('else-where'))

    expect(await run('singing')).toMatchObject({
        splits: null,
        outcomes: ['error', 'invalid'],
    })
})

test('asks nothing when every word is split', async () => {
    expect((await run('sing\u2027ing it')).splits).toEqual([])
    expect(generateText).not.toHaveBeenCalled()
})
