import { parseWebAddress } from '@looney/domain/event'
import { moveBefore } from '@looney/domain/ordering'
import { REFERENCE_NAME, REFERENCE_URL } from '@looney/domain/site'
import type { Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { boundTextOrRefuse, refuse } from '../lib/refuse'

/** In the order the website shows them. */
export async function listReferences(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    return ctx.db
        .query('reference')
        .withIndex('by_organizationId_and_position', (q) =>
            q.eq('organizationId', organizationId)
        )
        .collect()
}

async function requireReference(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    referenceId: Id<'reference'>
) {
    const reference = await ctx.db.get(referenceId)

    return reference?.organizationId === organizationId
        ? reference
        : refuse('NOT_FOUND')
}

const boundName = (name: string) => boundTextOrRefuse(name, REFERENCE_NAME)

function boundUrl(url: string) {
    return boundTextOrRefuse(
        parseWebAddress(url) ?? refuse('WEB_ADDRESS_INVALID', 'referenceUrl'),
        REFERENCE_URL
    )
}

/** Refuses what `addReference` would, before a logo is stored for it. */
export function boundReference({ name, url }: { name: string; url: string }) {
    return { name: boundName(name), url: boundUrl(url) }
}

/** Adds at the end. The logo must have passed `inspectLogo`. */
export async function addReference(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    given: { name: string; url: string; logoId: Id<'_storage'> }
) {
    const references = await listReferences(ctx, organizationId)

    return ctx.db.insert('reference', {
        organizationId,
        ...boundReference(given),
        logoId: given.logoId,
        position: (references.at(-1)?.position ?? -1) + 1,
    })
}

export async function updateReference(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    referenceId: Id<'reference'>,
    { name, url }: { name?: string; url?: string }
) {
    await requireReference(ctx, organizationId, referenceId)
    await ctx.db.patch(referenceId, {
        ...(name !== undefined && { name: boundName(name) }),
        ...(url !== undefined && { url: boundUrl(url) }),
    })
}

/** Deletes the logo it replaces. The new one must have passed `inspectLogo`. */
export async function replaceReferenceLogo(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    referenceId: Id<'reference'>,
    logoId: Id<'_storage'>
) {
    const reference = await requireReference(ctx, organizationId, referenceId)

    await ctx.db.patch(referenceId, { logoId })
    await ctx.storage.delete(reference.logoId)
}

/** Puts a reference in front of another one, or at the end for `null`. */
export async function moveReference(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    referenceId: Id<'reference'>,
    beforeReferenceId: Id<'reference'> | null
) {
    await requireReference(ctx, organizationId, referenceId)

    const references = await listReferences(ctx, organizationId)
    const order = moveBefore(
        references.map(({ _id }) => _id),
        referenceId,
        beforeReferenceId
    )

    for (const reference of references) {
        const position = order.indexOf(reference._id)

        if (reference.position !== position) {
            await ctx.db.patch(reference._id, { position })
        }
    }
}

export async function removeReference(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    referenceId: Id<'reference'>
) {
    const reference = await requireReference(ctx, organizationId, referenceId)

    await ctx.db.delete(referenceId)
    await ctx.storage.delete(reference.logoId)
}
