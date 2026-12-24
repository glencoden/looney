export const REFUSAL_CODES = [
    'NOT_SIGNED_IN',
    'NOT_FOUND',
    'ADMIN_ONLY',
    'RATE_LIMITED',
    'TEXT_REQUIRED',
    'TEXT_TOO_LONG',
    'EMAIL_INVALID',
    'NAME_TAKEN',
    'LAST_ADMIN',
    'ALREADY_MEMBER',
    'ALREADY_INVITED',
    'INVITATION_EXPIRED',
    'INVITATION_WRONG_ADDRESS',
    'SYLLABLE_CHECK_FAILED',
    'DATE_INVALID',
    'WEB_ADDRESS_INVALID',
    'NOT_A_MEMBER',
    'SECRET_INVALID',
    'SECRET_TAKEN',
    'SESSION_NOT_STARTED',
    'SESSION_STARTED',
    'SESSION_ENDED',
    'SESSION_FULL',
    'QUEUE_CHANGED',
    'LIP_LIMIT_REACHED',
    'SONG_ALREADY_CHOSEN',
    'STAGE_KEY_UNKNOWN',
    'LOGO_TOO_LARGE',
    'LOGO_NOT_AN_IMAGE',
    'LOGO_UNSAFE',
    'SENT_TOO_FAST',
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
