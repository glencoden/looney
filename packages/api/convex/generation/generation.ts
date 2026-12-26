import { internalMutation } from '../_generated/server'
import { recordGeneration } from './generationModel'
import { generationTables } from './tables'

/** Called by an action for its `GenerationStore`. */
export const record = internalMutation({
    args: generationTables.generation.validator.fields,
    handler: async (ctx, generation) => {
        await recordGeneration(ctx, generation)
    },
})
