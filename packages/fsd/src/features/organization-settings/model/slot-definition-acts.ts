import { api } from '@looney/api/convex'
import type { Id } from '@looney/api/convex/dataModel'
import { moveStep } from '@looney/domain/ordering'
import type { OptimisticLocalStore } from 'convex/browser'
import { useMutation } from 'convex/react'
import type { FunctionReturnType } from 'convex/server'

export type SlotDefinition = FunctionReturnType<
    typeof api.organization.slotDefinition.list
>[number]

function changeList(
    store: OptimisticLocalStore,
    organizationId: Id<'organization'>,
    change: (definitions: SlotDefinition[]) => SlotDefinition[]
) {
    const definitions = store.getQuery(api.organization.slotDefinition.list, {
        organizationId,
    })

    if (definitions) {
        store.setQuery(
            api.organization.slotDefinition.list,
            { organizationId },
            change(definitions)
        )
    }
}

/** The changes to one slot definition that show before the server confirms them. */
export function useSlotDefinitionActs() {
    const rename = useMutation(
        api.organization.slotDefinition.rename
    ).withOptimisticUpdate(
        (store, { organizationId, slotDefinitionId, name }) =>
            changeList(store, organizationId, (definitions) =>
                definitions.map((definition) =>
                    definition._id === slotDefinitionId
                        ? { ...definition, name }
                        : definition
                )
            )
    )
    const move = useMutation(
        api.organization.slotDefinition.move
    ).withOptimisticUpdate(
        (store, { organizationId, slotDefinitionId, direction }) =>
            changeList(store, organizationId, (definitions) =>
                moveStep(
                    definitions,
                    ({ _id }) => _id === slotDefinitionId,
                    direction
                )
            )
    )

    return { rename, move }
}
