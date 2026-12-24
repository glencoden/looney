import { test } from 'vitest'
import { limitPerKey, type RateLimit } from './rateLimit'
import { createTest, expectRefusal } from './test.setup'

const ONCE: RateLimit = {
    name: 'once',
    config: { kind: 'fixed window', rate: 1, period: 60_000 },
}

test('refuses beyond the rate, for that key alone', async () => {
    const t = createTest()

    await t.mutation((ctx) => limitPerKey(ctx, ONCE, 'a'))
    await expectRefusal(
        t.mutation((ctx) => limitPerKey(ctx, ONCE, 'a')),
        'RATE_LIMITED'
    )
    await t.mutation((ctx) => limitPerKey(ctx, ONCE, 'b'))
})
