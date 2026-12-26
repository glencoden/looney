import type { PaginationOptions } from 'convex/server'
import type { Doc, Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import { logReader } from '../event/eventLogModel'
import { getEvent } from '../event/eventModel'
import { listCalls } from './botTurnModel'
import { getMessages } from './chatMessageModel'

export async function paginateBotTurns(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    paginationOpts: PaginationOptions
) {
    return ctx.db
        .query('chat_bot_turn')
        .withIndex('by_organizationId', (q) =>
            q.eq('organizationId', organizationId)
        )
        .order('desc')
        .paginate(paginationOpts)
}

/** Gives the function that reads a turn as an admin sees it. */
export async function turnReader(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    const { readChange } = await logReader(ctx, organizationId)

    async function changesOf({ outcome }: Doc<'chat_bot_call'>) {
        switch (outcome.kind) {
            case 'refused':
                return []
            case 'dry-run':
                return outcome.changes
            case 'applied': {
                const changes = await Promise.all(
                    outcome.changeIds.map((id) => ctx.db.get(id))
                )

                return Promise.all(
                    changes
                        .filter((change) => change !== null)
                        .map(async ({ eventId, change }) => ({
                            eventId,
                            eventTitle:
                                (await ctx.db.get(eventId))?.title ?? '',
                            change,
                        }))
                )
            }
        }
    }

    return async (turn: Doc<'chat_bot_turn'>) => {
        const calls = await listCalls(ctx, turn._id)
        const messages = await getMessages(ctx, turn.chatMessageIds)

        return {
            _id: turn._id,
            startedAt: turn._creationTime,
            isDryRun: turn.isDryRun,
            groupName: (await ctx.db.get(turn.chatGroupId))?.name ?? '',
            /** Null while it runs. */
            result: turn.end?.result ?? null,
            messages: messages.map(
                ({ _id, senderName, sentAt, text, attachments }) => ({
                    _id,
                    senderName,
                    sentAt,
                    text,
                    attachments: attachments.length,
                })
            ),
            calls: await Promise.all(
                calls.map(async (call) => ({
                    _id: call._id,
                    reason: call.reason,
                    chatMessageIds: call.chatMessageIds,
                    error:
                        call.outcome.kind === 'refused'
                            ? call.outcome.error
                            : null,
                    changes: await Promise.all(
                        (await changesOf(call)).map(
                            async ({ eventId, eventTitle, change }) => ({
                                /** Null where there is no event to open. */
                                eventId:
                                    eventId &&
                                    (await getEvent(
                                        ctx,
                                        organizationId,
                                        eventId
                                    ))
                                        ? eventId
                                        : null,
                                eventTitle,
                                change: await readChange(change),
                            })
                        )
                    ),
                }))
            ),
        }
    }
}
