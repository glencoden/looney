import { v } from 'convex/values'
import { memberMutation } from '../lib/functions'
import { actorOf } from './actor'
import { updateLineupSlot } from './lineupSlotModel'

const duty = v.optional(v.boolean())

export const update = memberMutation({
    args: {
        lineupSlotId: v.id('event_lineup_slot'),
        userId: v.optional(v.union(v.id('user'), v.null())),
        note: v.optional(v.string()),
        carryThere: duty,
        setup: duty,
        carryBack: duty,
    },
    handler: async (ctx, { lineupSlotId, ...change }) => {
        await updateLineupSlot(
            ctx,
            ctx.organization._id,
            actorOf(ctx),
            lineupSlotId,
            change
        )
    },
})
