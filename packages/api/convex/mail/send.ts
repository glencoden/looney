import { Resend } from 'resend'

function requireEnv(name: string): string {
    const value = process.env[name]

    if (!value) {
        throw new Error(`${name} is not set on this deployment`)
    }

    return value
}

/** Callable from actions only, because it reaches Resend over the network. */
export async function sendMail(message: {
    to: string
    subject: string
    text: string
}) {
    const resend = new Resend(requireEnv('RESEND_API_KEY'))

    const { error } = await resend.emails.send({
        from: requireEnv('RESEND_FROM'),
        ...message,
    })

    if (error) {
        throw new Error(`Resend rejected the message: ${error.message}`)
    }
}
