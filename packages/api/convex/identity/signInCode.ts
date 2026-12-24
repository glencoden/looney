import { v } from 'convex/values'
import { internalAction } from '../_generated/server'
import { sendMail } from '../mail/send'

export const send = internalAction({
    args: {
        to: v.string(),
        code: v.string(),
        validMinutes: v.number(),
    },
    handler: async (_ctx, { to, code, validMinutes }) => {
        await sendMail({
            to,
            subject: `${code} is your Looney sign-in code`,
            text: `Your sign-in code is ${code}. It is valid for ${validMinutes} minutes.`,
        })
    },
})
