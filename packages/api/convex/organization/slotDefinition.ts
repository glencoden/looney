import { v } from 'convex/values'
import { internalMutation } from '../_generated/server'
import { actorOf } from '../event/actor'
import { adminMutation, memberQuery } from '../lib/functions'
import { requireOrganizationBySlug } from './organizationModel'
import {
    addSlotDefinition,
    archiveSlotDefinition,
    listSlotDefinitions,
    moveSlotDefinition,
    renameSlotDefinition,
} from './slotDefinitionModel'

export const list = memberQuery({
    args: {},
    handler: async (ctx) => {
        const definitions = await listSlotDefinitions(ctx, ctx.organization._id)

        return definitions.map(({ _id, name }) => ({ _id, name }))
    },
})

export const add = adminMutation({
    args: { name: v.string(), today: v.string() },
    handler: async (ctx, { name, today }) => {
        await addSlotDefinition(
            ctx,
            ctx.organization._id,
            actorOf(ctx),
            name,
            today
        )
    },
})

export const rename = adminMutation({
    args: { slotDefinitionId: v.id('slot_definition'), name: v.string() },
    handler: async (ctx, { slotDefinitionId, name }) => {
        await renameSlotDefinition(
            ctx,
            ctx.organization._id,
            slotDefinitionId,
            name
        )
    },
})

export const move = adminMutation({
    args: {
        slotDefinitionId: v.id('slot_definition'),
        direction: v.union(v.literal('up'), v.literal('down')),
    },
    handler: async (ctx, { slotDefinitionId, direction }) => {
        await moveSlotDefinition(
            ctx,
            ctx.organization._id,
            slotDefinitionId,
            direction
        )
    },
})

export const archive = adminMutation({
    args: { slotDefinitionId: v.id('slot_definition') },
    handler: async (ctx, { slotDefinitionId }) => {
        await archiveSlotDefinition(ctx, ctx.organization._id, slotDefinitionId)
    },
})

/** Does nothing for an organization that already has slot definitions. Run from the CLI. */
export const seed = internalMutation({
    args: {
        organizationSlug: v.string(),
        names: v.array(v.string()),
        today: v.string(),
    },
    handler: async (ctx, { organizationSlug, names, today }) => {
        const organization = await requireOrganizationBySlug(
            ctx,
            organizationSlug
        )

        if ((await listSlotDefinitions(ctx, organization._id)).length > 0) {
            return
        }

        for (const name of names) {
            await addSlotDefinition(
                ctx,
                organization._id,
                { kind: 'system', reason: 'command-line' },
                name,
                today
            )
        }
    },
})
