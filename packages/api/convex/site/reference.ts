import { isVectorLogo } from '@looney/domain/site'
import { v } from 'convex/values'
import { internal } from '../_generated/api'
import type { Doc, Id } from '../_generated/dataModel'
import {
    internalAction,
    internalMutation,
    type QueryCtx,
} from '../_generated/server'
import {
    adminAction,
    adminMutation,
    adminQuery,
    publicQuery,
} from '../lib/functions'
import {
    getOrganizationBySlug,
    requireOrganizationBySlug,
} from '../organization/organizationModel'
import { acceptLogo, withAcceptedLogo } from './logo'
import {
    addReference,
    boundReference,
    listReferences,
    moveReference,
    removeReference,
    replaceReferenceLogo,
    updateReference,
} from './referenceModel'

async function shownReference(
    ctx: QueryCtx,
    { name, url, logoId }: Doc<'reference'>
) {
    const logo = await ctx.db.system.get('_storage', logoId)

    return {
        name,
        url,
        logoUrl: await ctx.storage.getUrl(logoId),
        /** An SVG, which has no pixels to resize. */
        isVector: isVectorLogo(logo?.contentType ?? ''),
    }
}

export const list = adminQuery({
    args: {},
    handler: async (ctx) => {
        const references = await listReferences(ctx, ctx.organization._id)

        return Promise.all(
            references.map(async (reference) => ({
                _id: reference._id,
                ...(await shownReference(ctx, reference)),
            }))
        )
    },
})

/** What the website shows, in its order. */
export const listPublic = publicQuery({
    args: { organizationSlug: v.string() },
    handler: async (ctx, { organizationSlug }) => {
        const organization = await getOrganizationBySlug(ctx, organizationSlug)
        const references = organization
            ? await listReferences(ctx, organization._id)
            : []
        const shown = await Promise.all(
            references.map((reference) => shownReference(ctx, reference))
        )

        return shown.flatMap(({ logoUrl, ...reference }) =>
            logoUrl ? { ...reference, logoUrl } : []
        )
    },
})

/** Where the browser sends a logo, before `add` or `replaceLogo` names it. */
export const generateLogoUploadUrl = adminMutation({
    args: {},
    handler: async (ctx) => ctx.storage.generateUploadUrl(),
})

/** `uploadId` is the file as sent, which is gone afterwards whatever happens. */
export const add = adminAction({
    args: { name: v.string(), url: v.string(), uploadId: v.id('_storage') },
    handler: async (ctx, { uploadId, ...given }): Promise<Id<'reference'>> => {
        boundReference(given)

        return withAcceptedLogo(ctx, uploadId, (logoId) =>
            ctx.runMutation(internal.site.reference.insert, {
                organizationId: ctx.organizationId,
                ...given,
                logoId,
            })
        )
    },
})

export const replaceLogo = adminAction({
    args: { referenceId: v.id('reference'), uploadId: v.id('_storage') },
    handler: async (ctx, { referenceId, uploadId }): Promise<null> => {
        await withAcceptedLogo(ctx, uploadId, (logoId) =>
            ctx.runMutation(internal.site.reference.setLogo, {
                organizationId: ctx.organizationId,
                referenceId,
                logoId,
            })
        )

        return null
    },
})

export const update = adminMutation({
    args: {
        referenceId: v.id('reference'),
        name: v.optional(v.string()),
        url: v.optional(v.string()),
    },
    handler: async (ctx, { referenceId, ...change }) => {
        await updateReference(ctx, ctx.organization._id, referenceId, change)
    },
})

export const move = adminMutation({
    args: {
        referenceId: v.id('reference'),
        beforeReferenceId: v.union(v.id('reference'), v.null()),
    },
    handler: async (ctx, { referenceId, beforeReferenceId }) => {
        await moveReference(
            ctx,
            ctx.organization._id,
            referenceId,
            beforeReferenceId
        )
    },
})

export const remove = adminMutation({
    args: { referenceId: v.id('reference') },
    handler: async (ctx, { referenceId }) => {
        await removeReference(ctx, ctx.organization._id, referenceId)
    },
})

export const insert = internalMutation({
    args: {
        organizationId: v.id('organization'),
        name: v.string(),
        url: v.string(),
        logoId: v.id('_storage'),
    },
    handler: async (ctx, { organizationId, ...given }) =>
        addReference(ctx, organizationId, given),
})

export const setLogo = internalMutation({
    args: {
        organizationId: v.id('organization'),
        referenceId: v.id('reference'),
        logoId: v.id('_storage'),
    },
    handler: async (ctx, { organizationId, referenceId, logoId }) => {
        await replaceReferenceLogo(ctx, organizationId, referenceId, logoId)
    },
})

/** For `scripts/seed-references.mjs`, which has no sign-in. */
export const generateSeedUploadUrl = internalMutation({
    args: {},
    handler: async (ctx) => ctx.storage.generateUploadUrl(),
})

/** Adds a reference unless the organization has one of that name. Run from the CLI. */
export const seed = internalAction({
    args: {
        organizationSlug: v.string(),
        name: v.string(),
        url: v.string(),
        uploadId: v.id('_storage'),
    },
    handler: async (
        ctx,
        { organizationSlug, uploadId, ...given }
    ): Promise<boolean> => {
        const logoId = await acceptLogo(ctx, uploadId)
        const isAdded: boolean = await ctx.runMutation(
            internal.site.reference.insertSeed,
            { organizationSlug, ...given, logoId }
        )

        if (!isAdded) {
            await ctx.storage.delete(logoId)
        }

        return isAdded
    },
})

export const insertSeed = internalMutation({
    args: {
        organizationSlug: v.string(),
        name: v.string(),
        url: v.string(),
        logoId: v.id('_storage'),
    },
    handler: async (ctx, { organizationSlug, ...given }) => {
        const { _id } = await requireOrganizationBySlug(ctx, organizationSlug)
        const references = await listReferences(ctx, _id)

        if (references.some(({ name }) => name === given.name)) {
            return false
        }

        await addReference(ctx, _id, given)

        return true
    },
})
