import { v } from 'convex/values'
import { adminMutation, adminQuery } from '../lib/functions'
import { getLatestUpload } from './diagnosticModel'
import { createStageKey, listStageKeys, revokeStageKey } from './stageKeyModel'

export const list = adminQuery({
    args: {},
    handler: async (ctx) => {
        const keys = await listStageKeys(ctx, ctx.organization._id)

        return Promise.all(
            keys.map(async ({ _id, _creationTime, name }) => ({
                _id,
                name,
                createdAt: _creationTime,
                /** When a tool last sent diagnostics with it. */
                lastUsedAt:
                    (await getLatestUpload(ctx, _id))?._creationTime ?? null,
            }))
        )
    },
})

/** Answers with the key, which cannot be read again. */
export const create = adminMutation({
    args: { name: v.string() },
    handler: async (ctx, { name }) =>
        createStageKey(ctx, ctx.organization._id, name),
})

/** The tools that hold it show nothing more. */
export const revoke = adminMutation({
    args: { stageKeyId: v.id('stage_key') },
    handler: async (ctx, { stageKeyId }) => {
        await revokeStageKey(ctx, ctx.organization._id, stageKeyId)
    },
})
