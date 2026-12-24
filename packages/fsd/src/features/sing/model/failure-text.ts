import { refusalCodeOf } from '@looney/domain/refusal'
import { ConvexError } from 'convex/values'
import type { Dictionary } from '../lib/dictionary'

/** What to tell the guest about an act that failed. */
export function failureText(error: unknown, texts: Dictionary): string {
    const code = error instanceof ConvexError ? refusalCodeOf(error.data) : null

    return (code && texts.refusal[code]) || texts.failed
}
