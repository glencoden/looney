export const REFUSAL_CODES = [
    'NOT_SIGNED_IN',
    'NOT_FOUND',
    'ADMIN_ONLY',
    'RATE_LIMITED',
    'TEXT_REQUIRED',
    'TEXT_TOO_LONG',
] as const

export type RefusalCode = (typeof REFUSAL_CODES)[number]

/**
 * What a refusal carries to the client. `detail` reaches the caller verbatim,
 * so it names a field or a limit, never the contents of a row.
 */
export type Refusal = { code: RefusalCode; detail?: string }

export function refusalCodeOf(data: unknown): RefusalCode | null {
    if (typeof data !== 'object' || data === null || !('code' in data)) {
        return null
    }

    return REFUSAL_CODES.find((code) => code === data.code) ?? null
}
