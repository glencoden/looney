import type { TextBound } from '../text-bound'

export const LEGACY_JOIN_SECRET: TextBound = {
    field: 'legacyJoinSecret',
    maxLength: 200,
    required: false,
}

/**
 * Takes the secret itself or the whole old join link, `…/start/<secret>`.
 * Null for a text that no such link could end with.
 */
export function parseLegacyJoinSecret(typed: string): string | null {
    const text = typed.trim()
    const secret = /\/start\/([^/?#]+)/.exec(text)?.[1] ?? text

    return /^[\w.~-]*$/.test(secret) ? secret : null
}
