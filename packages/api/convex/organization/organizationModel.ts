import {
    LEGACY_JOIN_SECRET,
    ORGANIZATION_NAME,
    parseLegacyJoinSecret,
} from '@looney/domain/organization'
import type { Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { boundTextOrRefuse, refuse } from '../lib/refuse'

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

/** Null for an empty secret too, which no organization has. */
export async function getOrganizationByLegacyJoinSecret(
    ctx: QueryCtx,
    secret: string
) {
    return secret === ''
        ? null
        : ctx.db
              .query('organization')
              .withIndex('by_legacyJoinSecret', (q) =>
                  q.eq('legacyJoinSecret', secret)
              )
              .unique()
}

/** Takes a whole old join link too. An empty text turns those links off. */
export async function setLegacyJoinSecret(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    typed: string
) {
    const secret = boundTextOrRefuse(
        parseLegacyJoinSecret(typed) ?? refuse('SECRET_INVALID'),
        LEGACY_JOIN_SECRET
    )
    const holder = await getOrganizationByLegacyJoinSecret(ctx, secret)

    if (holder && holder._id !== organizationId) {
        refuse('SECRET_TAKEN')
    }

    await ctx.db.patch(organizationId, {
        legacyJoinSecret: secret === '' ? undefined : secret,
    })
}

/** `undefined` leaves the website without songs. */
export async function setWebsiteSetlist(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    setlistId: Id<'setlist'> | undefined
) {
    await ctx.db.patch(organizationId, { websiteSetlistId: setlistId })
}
