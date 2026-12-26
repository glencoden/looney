import { INGEST_SECRET_NAME } from '@looney/domain/chat'
import type { Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { boundTextOrRefuse, refuse } from '../lib/refuse'
import { hashSecret, mintSecret } from '../lib/secret'

/** Null for a revoked one too. */
export async function getIngestSecretByHash(ctx: QueryCtx, secretHash: string) {
    const secret = await ctx.db
        .query('chat_ingest_secret')
        .withIndex('by_secretHash', (q) => q.eq('secretHash', secretHash))
        .unique()

    return secret?.revokedAt === undefined ? secret : null
}

/** Without the revoked ones, oldest first. */
export async function listIngestSecrets(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    return ctx.db
        .query('chat_ingest_secret')
        .withIndex('by_organizationId_and_revokedAt', (q) =>
            q.eq('organizationId', organizationId).eq('revokedAt', undefined)
        )
        .collect()
}

/** Returns the secret itself, which is stored nowhere. */
export async function createIngestSecret(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    name: string
) {
    const secret = mintSecret()

    await ctx.db.insert('chat_ingest_secret', {
        organizationId,
        name: boundTextOrRefuse(name, INGEST_SECRET_NAME),
        secretHash: await hashSecret(secret),
    })

    return secret
}

export async function revokeIngestSecret(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    ingestSecretId: Id<'chat_ingest_secret'>
) {
    const secret = await ctx.db.get(ingestSecretId)

    if (
        secret?.organizationId !== organizationId ||
        secret.revokedAt !== undefined
    ) {
        refuse('NOT_FOUND')
    }

    await ctx.db.patch(ingestSecretId, { revokedAt: Date.now() })
}
