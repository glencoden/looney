import type { DragDropProvider } from '@dnd-kit/react'
import { isSortable } from '@dnd-kit/react/sortable'
import type { ComponentProps } from 'react'

type DragEnd = Parameters<
    NonNullable<ComponentProps<typeof DragDropProvider>['onDragEnd']>
>[0]

/**
 * What a drop in a sortable list asks for: the item, and the one it now stands
 * in front of, or null at the end. Null when nothing has moved.
 */
export function moveFromDrop<Id>(
    ids: readonly Id[],
    { canceled, operation: { source } }: DragEnd
): { moved: Id; before: Id | null } | null {
    if (
        canceled ||
        !isSortable(source) ||
        source.index === source.initialIndex
    ) {
        return null
    }

    const moved = ids[source.initialIndex]

    return moved === undefined
        ? null
        : {
              moved,
              before: ids.filter((id) => id !== moved)[source.index] ?? null,
          }
}
