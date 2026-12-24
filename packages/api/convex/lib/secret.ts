const SECRET_BYTES = 24
const PUBLIC_ID_BYTES = 10

function hexOf(bytes: Uint8Array): string {
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(
        ''
    )
}

function randomHex(length: number): string {
    return hexOf(crypto.getRandomValues(new Uint8Array(length)))
}

/** Unguessable, and safe as a segment of a URL. */
export function mintSecret(): string {
    return randomHex(SECRET_BYTES)
}

/** What is stored of a secret. Hashing needs no salt, since secrets are random. */
export async function hashSecret(secret: string): Promise<string> {
    const digest = await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(secret)
    )

    return hexOf(new Uint8Array(digest))
}

/** Names a public page. It grants reading that page and nothing else. */
export function mintPublicId(): string {
    return randomHex(PUBLIC_ID_BYTES)
}
