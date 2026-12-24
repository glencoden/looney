import { inspectLogo } from '@looney/domain/site'
import type { Id } from '../_generated/dataModel'
import type { ActionCtx } from '../_generated/server'
import { refuse } from '../lib/refuse'

/**
 * Judges an uploaded file and stores it again under the type its content has,
 * so that what is served never carries a type its sender made up. The upload
 * is deleted either way; a file that is no safe logo is refused.
 */
export async function acceptLogo(
    ctx: ActionCtx,
    uploadId: Id<'_storage'>
): Promise<Id<'_storage'>> {
    const upload = await ctx.storage.get(uploadId)

    if (!upload) {
        refuse('NOT_FOUND')
    }

    const bytes = new Uint8Array(await upload.arrayBuffer())
    const inspected = inspectLogo(bytes)

    await ctx.storage.delete(uploadId)

    if (!inspected.ok) {
        refuse(inspected.code)
    }

    return ctx.storage.store(new Blob([bytes], { type: inspected.type }))
}

/** A logo that passed but found no row to carry it is deleted again. */
export async function withAcceptedLogo<Result>(
    ctx: ActionCtx,
    uploadId: Id<'_storage'>,
    land: (logoId: Id<'_storage'>) => Promise<Result>
): Promise<Result> {
    const logoId = await acceptLogo(ctx, uploadId)

    try {
        return await land(logoId)
    } catch (error) {
        await ctx.storage.delete(logoId)
        throw error
    }
}
