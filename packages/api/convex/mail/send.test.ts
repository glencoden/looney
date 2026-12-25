import { testIdentityEmail } from '@looney/domain/identity'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { ActionCtx } from '../_generated/server'
import { sendMail } from './send'

const send = vi.hoisted(() => vi.fn(async () => ({ error: null })))

vi.mock('resend', () => ({
    Resend: class {
        emails = { send }
    },
}))

const INBOX = 'band@band.test'
const runMutation = vi.fn()

const answerTo = (replyTo: string) =>
    sendMail({ runMutation } as unknown as ActionCtx, {
        to: INBOX,
        replyTo,
        subject: 'Wedding',
        text: 'Hi',
    })

beforeEach(() => {
    vi.stubEnv('RESEND_API_KEY', 'key')
    vi.stubEnv('RESEND_FROM', 'Looney <noreply@band.test>')
})

afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
})

test('a message of a test identity is kept where it can be read back', async () => {
    vi.stubEnv('E2E_SECRET', 'secret')
    await answerTo(testIdentityEmail('1'))

    expect(send).not.toHaveBeenCalled()
    expect(runMutation).toHaveBeenCalledOnce()
})

test('no reply address silences a mail in production', async () => {
    vi.stubEnv('E2E_SECRET', '')
    await answerTo(testIdentityEmail('1'))

    expect(send).toHaveBeenCalledOnce()
})
