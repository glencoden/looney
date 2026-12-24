import type { RefusalCode } from '@looney/domain/refusal'
import {
    REFERENCE_LOGO_MAX_BYTES,
    REFERENCE_LOGO_TYPES,
} from '@looney/domain/site'
import { ConvexError } from 'convex/values'

export const LOGO_ACCEPT = REFERENCE_LOGO_TYPES.join(',')

export const logoRefusal = (code: RefusalCode) => new ConvexError({ code })

/** What the server would refuse, as far as it shows before the upload. */
export function refusalOfLogo({
    type,
    size,
}: Pick<File, 'type' | 'size'>): ConvexError<{ code: RefusalCode }> | null {
    if (!REFERENCE_LOGO_TYPES.some((allowed) => allowed === type)) {
        return logoRefusal('LOGO_NOT_AN_IMAGE')
    }

    return size > REFERENCE_LOGO_MAX_BYTES
        ? logoRefusal('LOGO_TOO_LARGE')
        : null
}
