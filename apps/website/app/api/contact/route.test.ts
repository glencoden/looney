import { beforeEach, expect, test, vi } from 'vitest'
import { POST } from './route'

const fetchMutation = vi.hoisted(() => vi.fn())

vi.mock('convex/nextjs', () => ({ fetchMutation }))

const post = (body: object, contentType = 'application/json') =>
    POST(
        new Request('https://band.example/api/contact', {
            method: 'POST',
            headers: { 'content-type': contentType },
            body: JSON.stringify(body),
        })
    )

beforeEach(() => fetchMutation.mockReset())

test('hands on what gives a machine away', async () => {
    await post({ website: 'https://spam.example', filledInMs: 5 })
    await post({})

    expect(fetchMutation.mock.calls.map(([, args]) => args)).toEqual([
        expect.objectContaining({
            website: 'https://spam.example',
            filledInMs: 5,
        }),
        expect.objectContaining({ website: '', filledInMs: 0 }),
    ])
})

test('takes nothing that a form of another site can send', async () => {
    expect((await post({}, 'text/plain')).status).toBe(415)
    expect(fetchMutation).not.toHaveBeenCalled()
})
