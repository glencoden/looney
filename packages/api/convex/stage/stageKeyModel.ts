import { STAGE_KEY_NAME } from '@looney/domain/stage'
import type { Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { boundTextOrRefuse, refuse } from '../lib/refuse'
import { hashSecret, mintSecret } from '../lib/secret'

/** Null for a revoked key too. */
export async function getStageKeyBySecret(ctx: QueryCtx, secret: string) {
    const keyHash = await hashSecret(secret)
    const stageKey = await ctx.db
        .query('stage_key')
        .withIndex('by_keyHash', (q) => q.eq('keyHash', keyHash))
        .unique()

    return stageKey?.revokedAt === undefined ? stageKey : null
}

/** Without the revoked ones, oldest first. */
export async function listStageKeys(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    return ctx.db
        .query('stage_key')
        .withIndex('by_organizationId_and_revokedAt', (q) =>
            q.eq('organizationId', organizationId).eq('revokedAt', undefined)
        )
        .collect()
}

/** Returns the key itself, which is stored nowhere. */
export async function createStageKey(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    name: string
) {
    const secret = mintSecret()

    await ctx.db.insert('stage_key', {
        organizationId,
        name: boundTextOrRefuse(name, STAGE_KEY_NAME),
        keyHash: await hashSecret(secret),
    })

    return secret
}

export async function revokeStageKey(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    stageKeyId: Id<'stage_key'>
) {
    const stageKey = await ctx.db.get(stageKeyId)

    if (
        stageKey?.organizationId !== organizationId ||
        stageKey.revokedAt !== undefined
    ) {
        refuse('NOT_FOUND')
    }

    await ctx.db.patch(stageKeyId, { revokedAt: Date.now() })
}

export async function deleteStageKeysOfTestRun(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    run: string
) {
    const stageKeys = await ctx.db
        .query('stage_key')
        .withIndex('by_organizationId_and_revokedAt', (q) =>
            q.eq('organizationId', organizationId)
        )
        .collect()

    for (const { _id, name } of stageKeys) {
        if (name.includes(run)) {
            await ctx.db.delete(_id)
        }
    }
}
