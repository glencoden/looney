const SECRET_BYTES = 24

/** Unguessable, and safe as a segment of a URL. */
export function mintSecret(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(SECRET_BYTES))

    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(
        ''
    )
}
