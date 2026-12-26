import { moveStep, type MoveDirection } from '@looney/domain/ordering'
import {
    isSameSlotName,
    SLOT_DEFINITION_NAME,
} from '@looney/domain/organization'
import type { Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import type { EventActor } from '../event/eventLedger'
import { addSlotToUpcomingEvents } from '../event/lineupSlotModel'
import { boundTextOrRefuse, refuse } from '../lib/refuse'

/** In the organization's order, without the archived ones. */
export async function listSlotDefinitions(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    return ctx.db
        .query('slot_definition')
        .withIndex('by_organizationId_and_archivedAt_and_position', (q) =>
            q.eq('organizationId', organizationId).eq('archivedAt', undefined)
        )
        .collect()
}

/** With the archived ones, which past lineups still name. In no order. */
export async function listSlotDefinitionsEverUsed(
    ctx: QueryCtx,
    organizationId: Id<'organization'>
) {
    return ctx.db
        .query('slot_definition')
        .withIndex('by_organizationId_and_archivedAt_and_position', (q) =>
            q.eq('organizationId', organizationId)
        )
        .collect()
}

async function requireSlotDefinition(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    slotDefinitionId: Id<'slot_definition'>
) {
    const definition = await ctx.db.get(slotDefinitionId)

    return definition?.organizationId === organizationId &&
        definition.archivedAt === undefined
        ? definition
        : refuse('NOT_FOUND')
}

/**
 * Adding the name of an archived slot definition brings that one back. Either
 * way it reaches the lineups of the events from `today` on.
 */
export async function addSlotDefinition(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    actor: EventActor,
    name: string,
    today: string
) {
    const bounded = boundTextOrRefuse(name, SLOT_DEFINITION_NAME)
    const active = await listSlotDefinitions(ctx, organizationId)

    if (active.some((definition) => isSameSlotName(definition.name, bounded))) {
        refuse('NAME_TAKEN')
    }

    const position = (active.at(-1)?.position ?? -1) + 1
    const archived = await ctx.db
        .query('slot_definition')
        .withIndex('by_organizationId_and_archivedAt_and_position', (q) =>
            q.eq('organizationId', organizationId).gt('archivedAt', undefined)
        )
        .collect()
    const returning = archived.find((definition) =>
        isSameSlotName(definition.name, bounded)
    )

    if (returning) {
        await ctx.db.patch(returning._id, {
            name: bounded,
            position,
            archivedAt: undefined,
        })
    }

    const slotDefinitionId =
        returning?._id ??
        (await ctx.db.insert('slot_definition', {
            organizationId,
            name: bounded,
            position,
        }))

    await addSlotToUpcomingEvents(
        ctx,
        organizationId,
        actor,
        slotDefinitionId,
        today
    )
}

export async function renameSlotDefinition(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    slotDefinitionId: Id<'slot_definition'>,
    name: string
) {
    const { _id } = await requireSlotDefinition(
        ctx,
        organizationId,
        slotDefinitionId
    )
    const bounded = boundTextOrRefuse(name, SLOT_DEFINITION_NAME)
    const active = await listSlotDefinitions(ctx, organizationId)

    if (
        active.some(
            (other) => other._id !== _id && isSameSlotName(other.name, bounded)
        )
    ) {
        refuse('NAME_TAKEN')
    }

    await ctx.db.patch(_id, { name: bounded })
}

export async function moveSlotDefinition(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    slotDefinitionId: Id<'slot_definition'>,
    direction: MoveDirection
) {
    await requireSlotDefinition(ctx, organizationId, slotDefinitionId)
    const moved = moveStep(
        await listSlotDefinitions(ctx, organizationId),
        ({ _id }) => _id === slotDefinitionId,
        direction
    )

    for (const [position, definition] of moved.entries()) {
        if (definition.position !== position) {
            await ctx.db.patch(definition._id, { position })
        }
    }
}

export async function archiveSlotDefinition(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    slotDefinitionId: Id<'slot_definition'>
) {
    const { _id } = await requireSlotDefinition(
        ctx,
        organizationId,
        slotDefinitionId
    )

    await ctx.db.patch(_id, { archivedAt: Date.now() })
}
