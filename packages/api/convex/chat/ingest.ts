import { MINUTE } from '@convex-dev/rate-limiter'
import { INGEST_BOUNDS, parseIngestBatch } from '@looney/domain/chat'
import { refusalCodeOf } from '@looney/domain/refusal'
import { ConvexError, v } from 'convex/values'
import { internal } from '../_generated/api'
import type { Id } from '../_generated/dataModel'
import { httpAction, internalMutation } from '../_generated/server'
import { limitPerKey, type RateLimit } from '../lib/rateLimit'
import { hashSecret } from '../lib/secret'
import { awaitPause } from './botTurnModel'
import { getBotMode, noteGroup, skipToNow } from './chatGroupModel'
import { storeMessage } from './chatMessageModel'
import { noteSender } from './chatSenderModel'
import { getIngestSecretByHash } from './ingestSecretModel'
import { chatSource, incomingChatMessage } from './tables'

const BATCHES_PER_ORGANIZATION: RateLimit = {
    name: 'chatIngestPerOrganization',
    config: { kind: 'token bucket', rate: 60, period: MINUTE },
}

/**
 * Null for a secret that opens nothing. Of a group nobody has linked, only its
 * name is kept.
 */
export const store = internalMutation({
    args: {
        secretHash: v.string(),
        source: chatSource,
        messages: v.array(incomingChatMessage),
    },
    handler: async (ctx, { secretHash, source, messages }) => {
        const secret = await getIngestSecretByHash(ctx, secretHash)

        if (!secret) {
            return null
        }

        const { organizationId } = secret

        await limitPerKey(ctx, BATCHES_PER_ORGANIZATION, organizationId)
        await ctx.db.patch(secret._id, { lastUsedAt: Date.now() })

        const count = { stored: 0, known: 0, ignored: 0 }
        const groupsWithNews = new Set<Id<'chat_group'>>()

        for (const message of messages) {
            const group = await noteGroup(ctx, organizationId, source, message)

            if (group?.linkedAt === undefined) {
                count.ignored += 1
                continue
            }

            if (await storeMessage(ctx, group, source, message)) {
                await noteSender(ctx, organizationId, source, message)
                groupsWithNews.add(group._id)
                count.stored += 1
            } else {
                count.known += 1
            }
        }

        const mode = await getBotMode(ctx, organizationId)

        for (const id of groupsWithNews) {
            const group = (await ctx.db.get(id))!

            await (mode === 'off'
                ? skipToNow(ctx, group)
                : awaitPause(ctx, group))
        }

        return count
    },
})

const answer = (status: number, body: object) => Response.json(body, { status })

/**
 * Takes messages from whoever watches a chat. A batch may be sent again: what
 * is stored already is counted as `known`.
 */
export const ingest = httpAction(async (ctx, request) => {
    const secret = /^Bearer (\S+)$/.exec(
        request.headers.get('authorization') ?? ''
    )?.[1]

    if (!secret) {
        return answer(401, { error: 'No ingest secret' })
    }

    if (Number(request.headers.get('content-length')) > INGEST_BOUNDS.body) {
        return answer(413, { error: 'The batch is too large' })
    }

    const text = await request.text()

    if (new TextEncoder().encode(text).length > INGEST_BOUNDS.body) {
        return answer(413, { error: 'The batch is too large' })
    }

    let body: unknown

    try {
        body = JSON.parse(text)
    } catch {
        return answer(400, { error: 'The body is no JSON' })
    }

    const batch = parseIngestBatch(body)

    if (!batch.ok) {
        return answer(400, { error: batch.error })
    }

    try {
        const count = await ctx.runMutation(internal.chat.ingest.store, {
            secretHash: await hashSecret(secret),
            source: 'signal',
            messages: batch.messages,
        })

        return count
            ? answer(200, count)
            : answer(401, { error: 'This ingest secret is not valid' })
    } catch (error) {
        if (
            error instanceof ConvexError &&
            refusalCodeOf(error.data) === 'RATE_LIMITED'
        ) {
            return answer(429, { error: 'Too many batches, wait a moment' })
        }

        throw error
    }
})
