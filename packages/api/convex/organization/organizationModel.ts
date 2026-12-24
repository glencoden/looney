import { ORGANIZATION_NAME } from '@looney/domain/organization'
import type { Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'
import { boundTextOrRefuse } from '../lib/refuse'

export async function getOrganizationBySlug(ctx: QueryCtx, slug: string) {
    return ctx.db
        .query('organization')
        .withIndex('by_slug', (q) => q.eq('slug', slug))
        .unique()
}

export async function getOrganizationName(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    return (await ctx.db.get(organizationId))?.name ?? null
}

/** For functions run from the CLI, where a wrong slug is a mistake to report. */
export async function requireOrganizationBySlug(ctx: QueryCtx, slug: string) {
    const organization = await getOrganizationBySlug(ctx, slug)

    if (!organization) {
        throw new Error(`No organization has the slug ${slug}`)
    }

    return organization
}

export async function ensureOrganization(
    ctx: MutationCtx,
    { name, slug }: { name: string; slug: string }
) {
    const organization = await getOrganizationBySlug(ctx, slug)

    return (
        organization?._id ??
        (await ctx.db.insert('organization', {
            name: boundTextOrRefuse(name, ORGANIZATION_NAME),
            slug,
        }))
    )
}

export async function renameOrganization(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    name: string
) {
    await ctx.db.patch(organizationId, {
        name: boundTextOrRefuse(name, ORGANIZATION_NAME),
    })
}
