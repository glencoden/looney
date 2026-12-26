import { calendarDayIn, HOME_TIME_ZONE } from '@looney/domain/calendar-day'
import { BOT_CALLS_PER_TURN } from '@looney/domain/chat'
import { refusalCodeOf, type Refusal } from '@looney/domain/refusal'
import { ConvexError, type Infer } from 'convex/values'
import { internal } from '../_generated/api'
import type { Doc, Id } from '../_generated/dataModel'
import type { MutationCtx } from '../lib/context'
import { refuse } from '../lib/refuse'
import type { EventActor } from '../event/eventLedger'
import { listChangesOfBotTurn } from '../event/eventLogModel'
import { createEvent, updateEvent } from '../event/eventModel'
import { getLineupSlotId, updateLineupSlot } from '../event/lineupSlotModel'
import {
    addScheduleItem,
    moveScheduleItem,
    removeScheduleItem,
    updateScheduleItem,
} from '../event/scheduleItemModel'
import type { BotAct } from './botAct'
import { getRunningTurn, listCalls } from './botTurnModel'
import type { botCallOutcome } from './tables'

type Outcome = Infer<typeof botCallOutcome>
type DryRun = Extract<Outcome, { kind: 'dry-run' }>

type SlotSettings = Extract<BotAct, { kind: 'create-event' }>['lineup'][number]

/** The rows a call has made, for the model to go on with. */
export type Created = {
    eventId?: Id<'event'>
    scheduleItemId?: Id<'event_schedule_item'>
}

function refuseDayOver(date: string | undefined) {
    if (
        date !== undefined &&
        date < calendarDayIn(Date.now(), HOME_TIME_ZONE)
    ) {
        refuse('DATE_INVALID', 'this day is over')
    }
}

async function setSlot(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    actor: EventActor,
    eventId: Id<'event'>,
    { slotDefinitionId, ...settings }: SlotSettings
) {
    const lineupSlotId = await getLineupSlotId(ctx, eventId, slotDefinitionId)

    if (!lineupSlotId) {
        refuse('NOT_FOUND', 'this event has no such slot')
    }

    await updateLineupSlot(ctx, organizationId, actor, lineupSlotId, settings)
}

/** Through the models a member's acts go through too. */
export async function performAct(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    actor: EventActor,
    act: BotAct
): Promise<Created> {
    switch (act.kind) {
        case 'set-event-fields':
            refuseDayOver(act.fields.date)
            await updateEvent(
                ctx,
                organizationId,
                actor,
                act.eventId,
                act.fields
            )

            return {}
        case 'add-schedule-item':
            return {
                scheduleItemId: await addScheduleItem(
                    ctx,
                    organizationId,
                    actor,
                    act.eventId,
                    act,
                    act.beforeItemId
                ),
            }
        case 'edit-schedule-item':
            await updateScheduleItem(
                ctx,
                organizationId,
                actor,
                act.scheduleItemId,
                act
            )

            return {}
        case 'move-schedule-item':
            await moveScheduleItem(
                ctx,
                organizationId,
                actor,
                act.scheduleItemId,
                act.beforeItemId
            )

            return {}
        case 'remove-schedule-item':
            await removeScheduleItem(
                ctx,
                organizationId,
                actor,
                act.scheduleItemId
            )

            return {}
        case 'set-lineup-slot': {
            const { kind: _, eventId, ...settings } = act

            await setSlot(ctx, organizationId, actor, eventId, settings)

            return {}
        }
        case 'create-event': {
            refuseDayOver(act.fields.date)

            const eventId = await createEvent(ctx, organizationId, actor, {
                location: '',
                ...act.fields,
            })

            for (const item of act.schedule) {
                await addScheduleItem(ctx, organizationId, actor, eventId, item)
            }

            for (const settings of act.lineup) {
                await setSlot(ctx, organizationId, actor, eventId, settings)
            }

            return { eventId }
        }
    }
}

/** What a call that is to be undone has changed, read before it is. */
export async function describeDryRun(
    ctx: MutationCtx,
    changes: Doc<'event_change'>[]
): Promise<DryRun> {
    const created = new Set(
        changes
            .filter(({ change }) => change.kind === 'created')
            .map(({ eventId }) => eventId)
    )

    return {
        kind: 'dry-run',
        changes: await Promise.all(
            changes.map(async ({ eventId, change }) => ({
                eventId: created.has(eventId) ? null : eventId,
                eventTitle: (await ctx.db.get(eventId))!.title,
                change,
            }))
        ),
    }
}

const DRY_RUN = 'dry-run'

/** Thrown by a dry run, which takes back everything it wrote. */
export const undoing = (outcome: DryRun) =>
    new ConvexError({ code: DRY_RUN, outcome })

function outcomeOfFailure(error: unknown): Outcome {
    if (error instanceof ConvexError) {
        const data = error.data as { code?: string; outcome?: DryRun } | Refusal

        if ('outcome' in data && data.code === DRY_RUN && data.outcome) {
            return data.outcome
        }

        const code = refusalCodeOf(data)

        if (code) {
            const { detail } = data as Refusal

            return {
                kind: 'refused',
                error: detail ? `${code}: ${detail}` : code,
            }
        }
    }

    throw error
}

type Grounds = { chatMessageIds: Id<'chat_message'>[]; reason: string }

type Call = Grounds & {
    botTurnId: Id<'chat_bot_turn'>
    tool: string
    /** As the model wrote it, in JSON. */
    input: string
    /** Text where the call named something that does not exist. */
    act: BotAct | string
}

const REASON_MAX_LENGTH = 300

/** A bot may go on from earlier messages, but never act on them alone. */
function groundsRefusal(turn: Doc<'chat_bot_turn'>, { chatMessageIds }: Call) {
    const shown = new Set([...turn.chatMessageIds, ...turn.earlierMessageIds])

    return chatMessageIds.every((id) => shown.has(id)) &&
        chatMessageIds.some((id) => turn.chatMessageIds.includes(id))
        ? null
        : 'Name the messages that say so, a new one among them'
}

/**
 * Performs one tool call and records it, whatever became of it. A call that is
 * refused has changed nothing, and neither has one of a dry run.
 */
export async function recordCall(ctx: MutationCtx, call: Call) {
    const { botTurnId, tool, input, act, chatMessageIds, reason } = call
    const turn = await getRunningTurn(ctx, botTurnId)

    if (!turn) {
        return { error: 'This turn is over. Stop.' }
    }

    const { organizationId, isDryRun } = turn

    if ((await listCalls(ctx, botTurnId)).length >= BOT_CALLS_PER_TURN) {
        return { error: 'No more calls are allowed. Stop.' }
    }

    const refusal = typeof act === 'string' ? act : groundsRefusal(turn, call)
    let created: Created = {}
    let outcome: Outcome

    if (refusal !== null || typeof act === 'string') {
        outcome = { kind: 'refused', error: refusal ?? '' }
    } else {
        try {
            // Nested, so that a refusal halfway leaves nothing behind.
            const applied: {
                created: Created
                changeIds: Id<'event_change'>[]
            } = await ctx.runMutation(internal.chat.botTurn.applyAct, {
                botTurnId,
                organizationId,
                isDryRun,
                act,
                chatMessageIds,
                reason: reason.slice(0, REASON_MAX_LENGTH),
            })

            created = applied.created
            outcome = { kind: 'applied', changeIds: applied.changeIds }
        } catch (error) {
            outcome = outcomeOfFailure(error)
        }
    }

    await ctx.db.insert('chat_bot_call', {
        organizationId,
        botTurnId,
        tool,
        input,
        chatMessageIds: refusal === null ? chatMessageIds : [],
        reason: reason.slice(0, REASON_MAX_LENGTH),
        outcome,
    })

    return outcome.kind === 'refused'
        ? { error: outcome.error }
        : {
              created,
              hasChanged:
                  outcome.kind === 'applied'
                      ? outcome.changeIds.length > 0
                      : outcome.changes.length > 0,
          }
}

/** Performs an act for `recordCall`. A dry run always ends in a throw. */
export async function applyAct(
    ctx: MutationCtx,
    {
        botTurnId,
        organizationId,
        isDryRun,
        act,
        ...grounds
    }: Grounds & {
        botTurnId: Id<'chat_bot_turn'>
        organizationId: Id<'organization'>
        isDryRun: boolean
        act: BotAct
    }
) {
    const before = await listChangesOfBotTurn(ctx, botTurnId)
    const created = await performAct(
        ctx,
        organizationId,
        { kind: 'bot', botTurnId, ...grounds },
        act
    )
    const changes = (await listChangesOfBotTurn(ctx, botTurnId)).slice(
        before.length
    )

    if (isDryRun) {
        throw undoing(await describeDryRun(ctx, changes))
    }

    return { created, changeIds: changes.map(({ _id }) => _id) }
}
