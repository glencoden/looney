import { findLogMismatch } from '@looney/domain/event'
import { userLabel } from '@looney/domain/identity'
import type { PaginationOptions } from 'convex/server'
import type { Doc, Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import { getUserProfile } from '../identity/userModel'
import { listSlotDefinitionsEverUsed } from '../organization/slotDefinitionModel'
import {
    readSnapshot,
    type EventActor,
    type StoredEventChange,
} from './eventLedger'

/** Oldest first. */
export async function listEventLog(ctx: QueryCtx, eventId: Id<'event'>) {
    return ctx.db
        .query('event_change')
        .withIndex('by_eventId', (q) => q.eq('eventId', eventId))
        .collect()
}

/** The latest one first. */
export async function paginateEventLog(
    ctx: QueryCtx,
    eventId: Id<'event'>,
    paginationOpts: PaginationOptions
) {
    return ctx.db
        .query('event_change')
        .withIndex('by_eventId', (q) => q.eq('eventId', eventId))
        .order('desc')
        .paginate(paginationOpts)
}

/** What one bot turn did, in the order it did it. */
export async function listChangesOfBotTurn(
    ctx: QueryCtx,
    botTurnId: Id<'chat_bot_turn'>
) {
    return ctx.db
        .query('event_change')
        .withIndex('by_botTurnId', (q) => q.eq('actor.botTurnId', botTurnId))
        .collect()
}

/** Null when the log leads to the event as it stands, else what is wrong. */
export async function checkEventLog(ctx: QueryCtx, event: Doc<'event'>) {
    return findLogMismatch(
        await listEventLog(ctx, event._id),
        await readSnapshot(ctx, event)
    )
}

/** Deleted ones too, in no telling order. */
export async function paginateEventsEverMade(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    paginationOpts: PaginationOptions
) {
    return ctx.db
        .query('event')
        .withIndex('by_organizationId_and_deletedAt_and_date', (q) =>
            q.eq('organizationId', organizationId)
        )
        .paginate(paginationOpts)
}

/** Reads the names a log stands for, each of them once. */
export async function logReader(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    const slotNames = new Map(
        (await listSlotDefinitionsEverUsed(ctx, organizationId)).map(
            ({ _id, name }) => [_id, name]
        )
    )
    const people = new Map<
        Id<'user'>,
        Promise<Awaited<ReturnType<typeof getUserProfile>>>
    >()

    /** Null for a person whose account is gone. */
    function readPerson(userId: Id<'user'>) {
        const person = people.get(userId) ?? getUserProfile(ctx, userId)

        people.set(userId, person)

        return person
    }

    const slotName = (slotDefinitionId: Id<'slot_definition'>) =>
        slotNames.get(slotDefinitionId) ?? ''

    async function readLabel(userId: Id<'user'> | null) {
        const person = userId && (await readPerson(userId))

        return userId && (person ? userLabel(person) : 'Someone who is gone')
    }

    async function readActor(actor: EventActor) {
        switch (actor.kind) {
            case 'member':
                return {
                    kind: actor.kind,
                    person: await readPerson(actor.userId),
                }
            case 'bot':
                return {
                    kind: actor.kind,
                    botTurnId: actor.botTurnId,
                    reason: actor.reason,
                }
            case 'system':
                return actor
        }
    }

    async function readChange(change: StoredEventChange) {
        switch (change.kind) {
            case 'created': {
                const { title, date, location } = change.fields

                return { kind: change.kind, title, date, location }
            }
            case 'reinstated':
            case 'deleted':
                return { kind: change.kind }
            case 'item-added':
            case 'item-removed':
                return {
                    kind: change.kind,
                    time: change.time,
                    label: change.label,
                }
            case 'item-edited': {
                const { kind, before, after } = change

                return { kind, before, after }
            }
            case 'item-moved': {
                const { kind, label, before, after } = change

                return { kind, label, before, after }
            }
            case 'slot-added':
                return {
                    kind: change.kind,
                    slot: slotName(change.slotDefinitionId),
                }
            case 'slot-member-set':
                return {
                    kind: change.kind,
                    slot: slotName(change.slotDefinitionId),
                    before: await readLabel(change.before),
                    after: await readLabel(change.after),
                }
            case 'slot-note-set':
                return {
                    kind: change.kind,
                    slot: slotName(change.slotDefinitionId),
                    before: change.before,
                    after: change.after,
                }
            case 'slot-duty-set':
                return {
                    kind: change.kind,
                    slot: slotName(change.slotDefinitionId),
                    duty: change.duty,
                    after: change.after,
                }
            default:
                return change
        }
    }

    return { readActor, readChange }
}
