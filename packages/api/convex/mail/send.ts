import { isTestIdentityEmail, normalizeEmail } from '@looney/domain/identity'
import { Resend } from 'resend'
import { internal } from '../_generated/api'
import type { ActionCtx } from '../_generated/server'
import { requireEnv } from '../lib/env'
import { mailHtml } from './html'

/** Mail to a test identity is kept to be read back, and never leaves. */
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
    if (isTestIdentityEmail(normalizeEmail(message.to))) {
        if (process.env.E2E_SECRET) {
            await ctx.runMutation(
                internal.identity.testIdentity.recordMail,
                message
            )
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
