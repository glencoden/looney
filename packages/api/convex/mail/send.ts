import { isTestIdentityEmail, normalizeEmail } from '@looney/domain/identity'
import { Resend } from 'resend'
import { internal } from '../_generated/api'
import type { ActionCtx } from '../_generated/server'
import { requireEnv } from '../lib/env'
import { mailHtml } from './html'

/**
 * Mail to a test identity, or in answer to one, is kept to be read back and
 * never leaves.
 */
export async function sendMail(
    ctx: ActionCtx,
    {
        replyTo,
        ...message
    }: {
        to: string
        subject: string
        text: string
        replyTo?: string
    }
) {
    const isReadBack = Boolean(process.env.E2E_SECRET)
    // Without the readback a stranger's reply address must not silence a mail.
    const testIdentity = [message.to, isReadBack ? replyTo : undefined].find(
        (address) => address && isTestIdentityEmail(normalizeEmail(address))
    )

    if (testIdentity) {
        if (isReadBack) {
            await ctx.runMutation(internal.identity.testIdentity.recordMail, {
                ...message,
                to: testIdentity,
            })
        }

        return
    }

    const resend = new Resend(requireEnv('RESEND_API_KEY'))
    const { error } = await resend.emails.send({
        from: requireEnv('RESEND_FROM'),
        ...message,
        replyTo,
        html: mailHtml(message.text),
    })

    if (error) {
        throw new Error(`Resend rejected the message: ${error.message}`)
    }
}
