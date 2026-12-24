import { HOUR, MINUTE } from '@convex-dev/rate-limiter'
import { normalizeEmail } from '@looney/domain/identity'
import { v } from 'convex/values'
import { internalAction, internalMutation } from '../_generated/server'
import { limitGlobally, limitPerKey, type RateLimit } from '../lib/rateLimit'
import { sendMail } from '../mail/send'

const CODES_PER_ADDRESS: RateLimit = {
    name: 'signInCodePerAddress',
    config: { kind: 'token bucket', rate: 5, period: 15 * MINUTE },
}

const CODES_IN_TOTAL: RateLimit = {
    name: 'signInCodeInTotal',
    config: { kind: 'token bucket', rate: 100, period: HOUR },
}

/** Refuses before a code is issued. Spends nothing where either limit is reached. */
export const claim = internalMutation({
    args: { email: v.string() },
    handler: async (ctx, { email }) => {
        await limitPerKey(ctx, CODES_PER_ADDRESS, normalizeEmail(email))
        await limitGlobally(ctx, CODES_IN_TOTAL)
    },
})

export const send = internalAction({
    args: {
        to: v.string(),
        code: v.string(),
        validMinutes: v.number(),
    },
    handler: async (ctx, { to, code, validMinutes }) => {
        await sendMail(ctx, {
            to,
            subject: `${code} is your Looney sign-in code`,
            text: `Your sign-in code is ${code}. It is valid for ${validMinutes} minutes.`,
        })
    },
})
