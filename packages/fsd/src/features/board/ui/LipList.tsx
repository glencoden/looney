import { useDraggable } from '@dnd-kit/react'
import { cn } from '@looney/ui/lib/utils'
import type { ReactNode, RefObject } from 'react'
import { CARD_HEIGHT, CARD_STEP } from '../lib/drop-target'
import type { Lip, LipId } from '../model/board'

const at = (position: number) => ({
    transform: `translateY(${position * CARD_STEP}px)`,
})

/**
 * Every card is placed by its number in the list, so any change of the order,
 * whoever made it, is seen as cards sliding to their places.
 */
export function LipList({
    ref,
    label,
    lips,
    heldId,
    gap,
    empty,
    children,
}: {
    ref: RefObject<HTMLOListElement | null>
    label: string
    lips: Lip[]
    /** The lip in hand, or still landing. */
    heldId: LipId | null
    /** Where the lip in hand would go, null while it is held elsewhere. */
    gap: number | null
    empty: ReactNode
    children: (lip: Lip, index: number) => ReactNode
}) {
    const others = lips.filter(({ _id }) => _id !== heldId)
    const places =
        lips.length + (gap !== null && others.length === lips.length ? 1 : 0)
    const placeOf = (lip: Lip, index: number) => {
        const order = others.indexOf(lip)

        if (order === -1) {
            return gap ?? index
        }

        return gap !== null && order >= gap ? order + 1 : order
    }

    return (
        <ol
            ref={ref}
            aria-label={label}
            className="relative mx-auto max-w-lg"
            style={{ height: Math.max(1, places) * CARD_STEP }}
        >
            {gap !== null && (
                <li
                    aria-hidden
                    className="absolute inset-x-0 top-0 border-4 border-dashed border-white bg-white/15"
                    style={{ ...at(gap), height: CARD_HEIGHT }}
                />
            )}
            {places === 0 && (
                <li className="flex h-24 items-center justify-center border-2 border-dashed border-white/40 px-4 text-center text-sm font-medium">
                    {empty}
                </li>
            )}
            {lips.map((lip, index) => (
                <li
                    key={lip._id}
                    className={cn(
                        'absolute inset-x-0 top-0 transition-transform duration-200 ease-out motion-reduce:transition-none',
                        lip._id === heldId && 'opacity-0'
                    )}
                    style={at(placeOf(lip, index))}
                >
                    {children(lip, index)}
                </li>
            ))}
        </ol>
    )
}

/** Lets a card be picked up, anywhere but on its menu. */
export function Draggable({
    id,
    disabled,
    children,
}: {
    id: LipId
    disabled: boolean
    children: ReactNode
}) {
    const { ref } = useDraggable({ id, disabled })

    return <div ref={ref}>{children}</div>
}
