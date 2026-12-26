import {
    addDays,
    calendarDayIn,
    HOME_TIME_ZONE,
    startOfDayIn,
} from '@looney/domain/calendar-day'
import {
    BOT_TURNS_PER_DAY,
    EARLIER_MESSAGES_PER_TURN,
    FRESH_MESSAGES_PER_TURN,
    retryDelayAfter,
    turnDueAt,
} from '@looney/domain/chat'
import type { Infer } from 'convex/values'
import { internal } from '../_generated/api'
import type { Doc, Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { getBotMode, stopWaiting } from './chatGroupModel'
import { listEarlierMessages, listFreshMessages } from './chatMessageModel'
import type { botTurnEnd } from './tables'

/** Past what all requests of a turn may take. */
const GIVE_UP_AFTER_MS = 5 * 60 * 1000

async function wakeAt(
    ctx: MutationCtx,
    { _id: chatGroupId }: Pick<Doc<'chat_group'>, '_id'>,
    since: number,
    at: number
) {
    const wakeId = await ctx.scheduler.runAt(at, internal.chat.botTurn.claim, {
        chatGroupId,
    })

    await ctx.db.patch(chatGroupId, { waiting: { since, wakeId } })
}

/** Puts the turn of a group off until its conversation pauses. */
export async function awaitPause(ctx: MutationCtx, group: Doc<'chat_group'>) {
    const now = Date.now()
    const since = group.waiting?.since ?? now

    await stopWaiting(ctx, group)
    await wakeAt(ctx, group, since, turnDueAt(since, now))
}

async function isDayUsedUp(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    today: string
) {
    const turns = await ctx.db
        .query('chat_bot_turn')
        .withIndex('by_organizationId', (q) =>
            q
                .eq('organizationId', organizationId)
                .gte('_creationTime', startOfDayIn(today, HOME_TIME_ZONE))
        )
        .take(BOT_TURNS_PER_DAY)

    return turns.length === BOT_TURNS_PER_DAY
}

/** How often these messages have been tried, this time included. */
async function attemptOf(
    ctx: QueryCtx,
    chatGroupId: Id<'chat_group'>,
    firstMessageId: Id<'chat_message'>
) {
    const last = await ctx.db
        .query('chat_bot_turn')
        .withIndex('by_chatGroupId', (q) => q.eq('chatGroupId', chatGroupId))
        .order('desc')
        .first()

    return last?.chatMessageIds[0] === firstMessageId ? last.attempt + 1 : 1
}

/**
 * Starts the turn of a group that has waited long enough. While another turn
 * of the group runs, its end sees to what has come in meanwhile.
 */
export async function claimBotTurn(
    ctx: MutationCtx,
    chatGroupId: Id<'chat_group'>
) {
    const group = await ctx.db.get(chatGroupId)

    if (!group) {
        return
    }

    await ctx.db.patch(chatGroupId, { waiting: undefined })

    const { organizationId } = group
    const mode = await getBotMode(ctx, organizationId)

    if (mode === 'off' || group.linkedAt === undefined || group.botTurnId) {
        return
    }

    const fresh = await listFreshMessages(ctx, group, FRESH_MESSAGES_PER_TURN)

    if (!fresh[0]) {
        return
    }

    const now = Date.now()
    const today = calendarDayIn(now, HOME_TIME_ZONE)

    if (await isDayUsedUp(ctx, organizationId, today)) {
        await wakeAt(
            ctx,
            group,
            now,
            startOfDayIn(addDays(today, 1), HOME_TIME_ZONE)
        )

        return
    }

    const earlier = await listEarlierMessages(
        ctx,
        group,
        EARLIER_MESSAGES_PER_TURN
    )
    const botTurnId = await ctx.db.insert('chat_bot_turn', {
        organizationId,
        chatGroupId,
        isDryRun: mode === 'dry-run',
        attempt: await attemptOf(ctx, chatGroupId, fresh[0]._id),
        chatMessageIds: fresh.map(({ _id }) => _id),
        earlierMessageIds: earlier.map(({ _id }) => _id),
    })

    await ctx.db.patch(chatGroupId, { botTurnId })
    await ctx.scheduler.runAfter(0, internal.chat.botTurn.run, { botTurnId })
    // An action that dies reports nothing.
    await ctx.scheduler.runAfter(
        GIVE_UP_AFTER_MS,
        internal.chat.botTurn.settle,
        {
            botTurnId,
            result: { status: 'failed', error: 'The turn took too long' },
        }
    )
}

export async function listCalls(ctx: QueryCtx, botTurnId: Id<'chat_bot_turn'>) {
    return ctx.db
        .query('chat_bot_call')
        .withIndex('by_botTurnId', (q) => q.eq('botTurnId', botTurnId))
        .collect()
}

/**
 * Ends a turn. The first end stands. The messages of a failed one are tried
 * again later, unless it has acted on them already.
 */
export async function settleBotTurn(
    ctx: MutationCtx,
    botTurnId: Id<'chat_bot_turn'>,
    result: Infer<typeof botTurnEnd>
) {
    const turn = await ctx.db.get(botTurnId)

    if (!turn || turn.end) {
        return
    }

    const now = Date.now()

    await ctx.db.patch(botTurnId, { end: { at: now, result } })
    await ctx.db.patch(turn.chatGroupId, { botTurnId: undefined })

    const calls = await listCalls(ctx, botTurnId)
    const hasActed = calls.some(({ outcome }) => outcome.kind !== 'refused')
    const retryDelay =
        result.status === 'failed' && !hasActed
            ? retryDelayAfter(turn.attempt)
            : null
    const group = (await ctx.db.get(turn.chatGroupId))!

    // Switched off or unlinked meanwhile, the group has been skipped to a
    // later message than this turn read.
    if (
        group.linkedAt === undefined ||
        (await getBotMode(ctx, turn.organizationId)) === 'off'
    ) {
        return
    }

    if (retryDelay !== null) {
        await stopWaiting(ctx, group)
        await wakeAt(ctx, group, now, now + retryDelay)

        return
    }

    const last = (await ctx.db.get(turn.chatMessageIds.at(-1)!))!
    const readUpTo = Math.max(last._creationTime, group.readUpTo ?? 0)

    await ctx.db.patch(group._id, { readUpTo })

    const [next] = await listFreshMessages(ctx, { ...group, readUpTo }, 1)

    if (next && !group.waiting) {
        await awaitPause(ctx, group)
    }
}

/** Null once the turn has ended, or its group or the bot been switched off. */
export async function getRunningTurn(
    ctx: QueryCtx,
    botTurnId: Id<'chat_bot_turn'>
) {
    const turn = await ctx.db.get(botTurnId)
    const group = turn && (await ctx.db.get(turn.chatGroupId))

    if (!turn || turn.end || group?.linkedAt === undefined) {
        return null
    }

    const mode = await getBotMode(ctx, turn.organizationId)

    return mode === 'off'
        ? null
        : { ...turn, isDryRun: turn.isDryRun || mode === 'dry-run' }
}
