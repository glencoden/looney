const SECRET_BYTES = 24
const PUBLIC_ID_BYTES = 10

function randomHex(length: number): string {
    const bytes = crypto.getRandomValues(new Uint8Array(length))

    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(
        ''
    )
}

/** Unguessable, and safe as a segment of a URL. */
export function mintSecret(): string {
    return randomHex(SECRET_BYTES)
}

/** Names a public page. It grants reading that page and nothing else. */
export function mintPublicId(): string {
    return randomHex(PUBLIC_ID_BYTES)
}
