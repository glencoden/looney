import { LINEUP_SLOT_NOTE, type Duty } from '@looney/domain/event'
import type { Doc, Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'
import { getUserProfile } from '../identity/userModel'
import { boundTextOrRefuse, refuse } from '../lib/refuse'
import { getMembership, listMembers } from '../organization/membershipModel'
import {
    listSlotDefinitions,
    listSlotDefinitionsEverUsed,
} from '../organization/slotDefinitionModel'
import { listUpcomingEvents } from './eventModel'

export type LineupSlotChange = Partial<Record<Duty, boolean>> & {
    /** Null leaves the slot open. */
    userId?: Id<'user'> | null
    note?: string
}

async function listSlots(ctx: QueryCtx, eventId: Id<'event'>) {
    return ctx.db
        .query('event_lineup_slot')
        .withIndex('by_eventId_and_slotDefinitionId', (q) =>
            q.eq('eventId', eventId)
        )
        .collect()
}

/**
 * Reads what the lineups of an organization share once, and gives the function
 * that reads one event's lineup in the order of the slot definitions. It holds
 * the slots of archived definitions too: `lineupOn` in the domain says which of
 * them an event still shows.
 */
export async function lineupReader(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    const definitions = new Map(
        (await listSlotDefinitionsEverUsed(ctx, organizationId)).map(
            (definition) => [definition._id, definition]
        )
    )
    const members = new Map(
        (await listMembers(ctx, organizationId)).map(({ user }) => [
            user._id,
            user,
        ])
    )

    async function personIn({ userId }: Doc<'event_lineup_slot'>) {
        if (!userId) {
            return null
        }

        const member = members.get(userId)
        const profile = member ?? (await getUserProfile(ctx, userId))

        return profile && { ...profile, isMember: member !== undefined }
    }

    return async (eventId: Id<'event'>) => {
        const entries = (await listSlots(ctx, eventId)).map((slot) => {
            const definition = definitions.get(slot.slotDefinitionId)

            if (!definition) {
                throw new Error(
                    `Lineup slot ${slot._id} names a slot definition that does not exist`
                )
            }

            return { slot, definition }
        })

        return Promise.all(
            entries
                .sort((a, b) => a.definition.position - b.definition.position)
                .map(async ({ slot, definition }) => ({
                    _id: slot._id,
                    name: definition.name,
                    definitionArchivedAt: definition.archivedAt ?? null,
                    person: await personIn(slot),
                    note: slot.note,
                    carryThere: slot.carryThere,
                    setup: slot.setup,
                    carryBack: slot.carryBack,
                }))
        )
    }
}

/** An event has at most one slot per definition. */
async function ensureSlot(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    eventId: Id<'event'>,
    slotDefinitionId: Id<'slot_definition'>
) {
    const slot = await ctx.db
        .query('event_lineup_slot')
        .withIndex('by_eventId_and_slotDefinitionId', (q) =>
            q.eq('eventId', eventId).eq('slotDefinitionId', slotDefinitionId)
        )
        .unique()

    if (!slot) {
        await ctx.db.insert('event_lineup_slot', {
            organizationId,
            eventId,
            slotDefinitionId,
            note: '',
            carryThere: false,
            setup: false,
            carryBack: false,
        })
    }
}

/** Gives an event the slots it lacks. */
export async function fillLineup(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    eventId: Id<'event'>
) {
    for (const { _id } of await listSlotDefinitions(ctx, organizationId)) {
        await ensureSlot(ctx, organizationId, eventId, _id)
    }
}

export async function addSlotToUpcomingEvents(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    slotDefinitionId: Id<'slot_definition'>,
    today: string
) {
    for (const { _id } of await listUpcomingEvents(
        ctx,
        organizationId,
        today
    )) {
        await ensureSlot(ctx, organizationId, _id, slotDefinitionId)
    }
}

export async function updateLineupSlot(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    lineupSlotId: Id<'event_lineup_slot'>,
    { userId, note, ...duties }: LineupSlotChange
) {
    const slot = await ctx.db.get(lineupSlotId)

    if (slot?.organizationId !== organizationId) {
        refuse('NOT_FOUND')
    }

    if (userId && !(await getMembership(ctx, organizationId, userId))) {
        refuse('NOT_A_MEMBER')
    }

    await ctx.db.patch(lineupSlotId, {
        ...duties,
        ...(note !== undefined && {
            note: boundTextOrRefuse(note, LINEUP_SLOT_NOTE),
        }),
        ...(userId !== undefined && { userId: userId ?? undefined }),
    })
}

export async function deleteLineup(ctx: MutationCtx, eventId: Id<'event'>) {
    for (const { _id } of await listSlots(ctx, eventId)) {
        await ctx.db.delete(_id)
    }
}

/** For a person whose row is about to go. One who only leaves stays named. */
export async function openSlotsOfUser(ctx: MutationCtx, userId: Id<'user'>) {
    const slots = await ctx.db
        .query('event_lineup_slot')
        .withIndex('by_userId', (q) => q.eq('userId', userId))
        .collect()

    for (const { _id } of slots) {
        await ctx.db.patch(_id, { userId: undefined })
    }
}
