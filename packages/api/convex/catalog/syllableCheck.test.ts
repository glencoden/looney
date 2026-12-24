import type { GenerationStore } from '@looney/ai'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { api, internal } from '../_generated/api'
import {
    createTest,
    expectRefusal,
    seedOrganization,
    type Test,
} from '../lib/test.setup'

const { hyphenateLyrics } = vi.hoisted(() => ({ hyphenateLyrics: vi.fn() }))

vi.mock('@looney/ai', () => ({ hyphenateLyrics }))

const { request, get } = api.catalog.syllableCheck
const SPLITS = ['sing\u2027ing']

beforeEach(() => {
    vi.useFakeTimers()
    vi.stubEnv('AI_GATEWAY_API_KEY', 'key')
    hyphenateLyrics.mockReset()
})

afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
})

async function seedCheck(t: Test) {
    const band = await seedOrganization(t)
    const { organizationId, admin } = band
    const syllableCheckId = await admin.as.mutation(request, {
        organizationId,
        lyrics: 'singing',
    })

    return {
        ...band,
        syllableCheckId,
        read: () => admin.as.query(get, { organizationId, syllableCheckId }),
    }
}

async function pass(t: Test, ms: number) {
    await vi.advanceTimersByTimeAsync(ms)
    await t.finishInProgressScheduledFunctions()
}

const runModelCall = (t: Test) => pass(t, 1)

test('lands the split words and stores the generation', async () => {
    const generation = {
        harness: 'hyphenate-lyrics',
        model: 'model',
        outcome: 'ok' as const,
        inputTokens: 10,
        outputTokens: 5,
        durationMs: 1,
    }

    hyphenateLyrics.mockImplementation(
        async ({ store }: { store: GenerationStore }) => {
            await store.record(generation)

            return SPLITS
        }
    )

    const t = createTest()
    const { organizationId, read } = await seedCheck(t)

    expect(await read()).toEqual({ status: 'pending' })
    await runModelCall(t)
    expect(await read()).toEqual({ status: 'done', splits: SPLITS })
    expect(await t.run((ctx) => ctx.db.query('generation').collect())).toEqual([
        expect.objectContaining({ organizationId, ...generation }),
    ])
})

test('lands a failure, and the first outcome stands', async () => {
    hyphenateLyrics.mockResolvedValue(null)

    const t = createTest()
    const { read, syllableCheckId } = await seedCheck(t)

    await runModelCall(t)
    await t.mutation(internal.catalog.syllableCheck.settle, {
        syllableCheckId,
        splits: SPLITS,
    })

    expect(await read()).toEqual({ status: 'failed' })
})

test('a check whose action died fails, and is deleted later', async () => {
    hyphenateLyrics.mockRejectedValue(new Error('gone'))

    const t = createTest()
    const { read } = await seedCheck(t)

    await runModelCall(t)
    expect(await read()).toEqual({ status: 'pending' })
    await pass(t, 5 * 60 * 1000)
    expect(await read()).toEqual({ status: 'failed' })
    await pass(t, 24 * 60 * 60 * 1000)
    expect(await read()).toBeNull()
})

test('only an admin of that organization asks and reads', async () => {
    hyphenateLyrics.mockResolvedValue([])

    const t = createTest()
    const { organizationId, member, syllableCheckId } = await seedCheck(t)
    const other = await seedOrganization(t, 'other')

    await expectRefusal(
        member.as.mutation(request, { organizationId, lyrics: 'singing' }),
        'ADMIN_ONLY'
    )
    expect(
        await other.admin.as.query(get, {
            organizationId: other.organizationId,
            syllableCheckId,
        })
    ).toBeNull()
    await runModelCall(t)
})

test('refuses more checks than the budget allows', async () => {
    hyphenateLyrics.mockResolvedValue([])

    const t = createTest()
    const { organizationId, admin } = await seedOrganization(t)
    const ask = () =>
        admin.as.mutation(request, { organizationId, lyrics: 'singing' })

    for (let count = 0; count < 10; count++) {
        await ask()
    }

    await expectRefusal(ask(), 'RATE_LIMITED')
    await runModelCall(t)
})
