import { testIdentityEmail } from '@looney/domain/identity'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { internal } from '../_generated/api'
import { createTest, expectRefusal, type Test } from '../lib/test.setup'

const EMAIL = testIdentityEmail('code')
const { claim } = internal.identity.signInCode

const PER_ADDRESS = 5
const IN_TOTAL = 100

beforeEach(() => {
    vi.useFakeTimers()
    vi.stubEnv('E2E_SECRET', 'secret')
    vi.stubEnv('BETTER_AUTH_SECRET', 'a-secret-of-more-than-32-characters')
})

afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
})

function requestCode(t: Test) {
    return t.fetch('/api/auth/email-otp/send-verification-otp', {
        method: 'POST',
        headers: {
            'content-type': 'application/json',
            origin: 'http://localhost:3000',
        },
        body: JSON.stringify({ email: EMAIL, type: 'sign-in' }),
    })
}

test('an address gets a few codes, however it is written, and others still get theirs', async () => {
    const t = createTest()

    for (let count = 0; count < PER_ADDRESS; count++) {
        await t.mutation(claim, { email: 'ada@band.test' })
    }

    await expectRefusal(
        t.mutation(claim, { email: ' Ada@band.test' }),
        'RATE_LIMITED'
    )
    await t.mutation(claim, { email: 'bob@band.test' })
})

test('all addresses together have a ceiling', async () => {
    const t = createTest()

    for (let count = 0; count < IN_TOTAL; count++) {
        await t.mutation(claim, { email: `ada${count}@band.test` })
    }

    await expectRefusal(
        t.mutation(claim, { email: 'bob@band.test' }),
        'RATE_LIMITED'
    )
})

test('a refused request leaves the code before it standing', async () => {
    const t = createTest()

    for (let count = 0; count < PER_ADDRESS; count++) {
        expect((await requestCode(t)).status).toBe(200)
    }

    const codes = () =>
        t.run((ctx) => ctx.db.query('test_identity_code').collect())
    const before = await codes()

    expect(before).toHaveLength(1)
    expect((await requestCode(t)).status).toBe(429)
    expect(await codes()).toEqual(before)
})
