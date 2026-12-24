/** Someone who signed up with an email code has no name. */
export function firstName({
    name,
    email,
}: {
    name: string
    email: string
}): string {
    const [first] = name.trim().split(/\s+/)
    const [mailbox = ''] = email.split(/[^\p{L}]/u)

    return first || mailbox.charAt(0).toUpperCase() + mailbox.slice(1)
}
