import { followBandChat, type BandChatCall } from '@looney/ai'
import { calendarDayIn, HOME_TIME_ZONE } from '@looney/domain/calendar-day'
import { paginationOptsValidator } from 'convex/server'
import { v } from 'convex/values'
import { internal } from '../_generated/api'
import {
    internalAction,
    internalMutation,
    internalQuery,
} from '../_generated/server'
import { requireEnv } from '../lib/env'
import { adminQuery } from '../lib/functions'
import { readBandChat } from './bandChatModel'
import { botAct, resolveCall, type BotAct } from './botAct'
import { applyAct as apply, recordCall } from './botCallModel'
import { claimBotTurn, getRunningTurn, settleBotTurn } from './botTurnModel'
import { paginateBotTurns, turnReader } from './botTurnView'
import { botTurnEnd } from './tables'

/** The latest one first. */
export const list = adminQuery({
    args: { paginationOpts: paginationOptsValidator },
    handler: async (ctx, { paginationOpts }) => {
        const organizationId = ctx.organization._id
        const { page, ...rest } = await paginateBotTurns(
            ctx,
            organizationId,
            paginationOpts
        )
        const readTurn = await turnReader(ctx, organizationId)

        return { ...rest, page: await Promise.all(page.map(readTurn)) }
    },
})

/** Takes the id as an address carries it. Null when it names no turn here. */
export const get = adminQuery({
    args: { botTurnId: v.string() },
    handler: async (ctx, args) => {
        const organizationId = ctx.organization._id
        const botTurnId = ctx.db.normalizeId('chat_bot_turn', args.botTurnId)
        const turn = botTurnId && (await ctx.db.get(botTurnId))

        return turn?.organizationId === organizationId
            ? (await turnReader(ctx, organizationId))(turn)
            : null
    },
})

export const claim = internalMutation({
    args: { chatGroupId: v.id('chat_group') },
    handler: async (ctx, { chatGroupId }) => {
        await claimBotTurn(ctx, chatGroupId)
    },
})

const botTurnId = v.id('chat_bot_turn')

/** Null for a turn that is over before it began. */
export const read = internalQuery({
    args: { botTurnId, today: v.string() },
    handler: async (ctx, { botTurnId, today }) => {
        const turn = await getRunningTurn(ctx, botTurnId)

        return (
            turn && {
                organizationId: turn.organizationId,
                ...(await readBandChat(ctx, turn, today)),
            }
        )
    },
})

export const run = internalAction({
    args: { botTurnId },
    handler: async (ctx, { botTurnId }) => {
        const turn = await ctx.runQuery(internal.chat.botTurn.read, {
            botTurnId,
            today: calendarDayIn(Date.now(), HOME_TIME_ZONE),
        })

        if (!turn) {
            return
        }

        const { organizationId, chat, refs } = turn

        async function perform(call: BandChatCall): Promise<string> {
            const { messages, reason } = call.input
            let act: BotAct | string

            try {
                act = resolveCall(call, refs)
            } catch (error) {
                act = (error as Error).message
            }

            const answer = await ctx.runMutation(
                internal.chat.botTurn.recordAct,
                {
                    botTurnId,
                    tool: call.tool,
                    input: JSON.stringify(call.input),
                    act,
                    chatMessageIds: refs.messages
                        .filter(([ref]) => messages.includes(ref))
                        .map(([, chatMessageId]) => chatMessageId),
                    reason,
                }
            )

            if ('error' in answer) {
                throw new Error(answer.error)
            }

            const { eventId, scheduleItemId } = answer.created
            const made = []

            if (eventId) {
                const ref = `e${refs.events.length + 1}`

                refs.events.push([ref, eventId])
                made.push(`event "${ref}"`)
            }

            if (scheduleItemId) {
                const ref = `i${refs.items.length + 1}`

                refs.items.push([ref, scheduleItemId])
                made.push(`schedule item "${ref}"`)
            }

            return answer.hasChanged
                ? ['Done.', ...made].join(' Created ')
                : 'Nothing changed, it says so already.'
        }

        const words = await followBandChat({
            chat,
            perform,
            apiKey: requireEnv('AI_GATEWAY_API_KEY'),
            store: {
                record: (generation) =>
                    ctx.runMutation(internal.generation.generation.record, {
                        organizationId,
                        botTurnId,
                        ...generation,
                    }),
            },
        })

        await ctx.runMutation(internal.chat.botTurn.settle, {
            botTurnId,
            result:
                words === null
                    ? {
                          status: 'failed',
                          error: 'The model did not answer',
                      }
                    : { status: 'done', words },
        })
    },
})

export const recordAct = internalMutation({
    args: {
        botTurnId,
        tool: v.string(),
        input: v.string(),
        act: v.union(botAct, v.string()),
        chatMessageIds: v.array(v.id('chat_message')),
        reason: v.string(),
    },
    handler: async (ctx, call) => recordCall(ctx, call),
})

export const applyAct = internalMutation({
    args: {
        botTurnId,
        organizationId: v.id('organization'),
        isDryRun: v.boolean(),
        act: botAct,
        chatMessageIds: v.array(v.id('chat_message')),
        reason: v.string(),
    },
    handler: async (ctx, act) => apply(ctx, act),
})

export const settle = internalMutation({
    args: { botTurnId, result: botTurnEnd },
    handler: async (ctx, { botTurnId, result }) => {
        await settleBotTurn(ctx, botTurnId, result)
    },
})
