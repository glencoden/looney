import { v } from 'convex/values'
import { adminMutation, adminQuery } from '../lib/functions'
import {
    createIngestSecret,
    listIngestSecrets,
    revokeIngestSecret,
} from './ingestSecretModel'

export const list = adminQuery({
    args: {},
    handler: async (ctx) => {
        const secrets = await listIngestSecrets(ctx, ctx.organization._id)

        return secrets.map(({ _id, _creationTime, name, lastUsedAt }) => ({
            _id,
            name,
            createdAt: _creationTime,
            lastUsedAt: lastUsedAt ?? null,
        }))
    },
})

/** Answers with the secret, which cannot be read again. */
export const create = adminMutation({
    args: { name: v.string() },
    handler: async (ctx, { name }) =>
        createIngestSecret(ctx, ctx.organization._id, name),
})

export const revoke = adminMutation({
    args: { ingestSecretId: v.id('chat_ingest_secret') },
    handler: async (ctx, { ingestSecretId }) => {
        await revokeIngestSecret(ctx, ctx.organization._id, ingestSecretId)
    },
})
