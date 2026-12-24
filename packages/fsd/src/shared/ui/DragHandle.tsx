import { cn } from '@looney/ui/lib/utils'
import { DotsSixVerticalIcon } from '@phosphor-icons/react'
import type { Ref } from 'react'

/** The grip a sortable row is dragged by. `label` names what it moves. */
export function DragHandle({
    ref,
    label,
    hidden,
    className,
}: {
    ref: Ref<HTMLButtonElement>
    label: string
    hidden?: boolean
    className?: string
}) {
    return (
        <button
            ref={ref}
            type="button"
            aria-label={`Move ${label}`}
            hidden={hidden}
            className={cn(
                'flex w-11 shrink-0 cursor-grab touch-none items-center justify-center outline-none hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:cursor-grabbing active:bg-yellow-300 [&[hidden]]:hidden',
                className
            )}
        >
            <DotsSixVerticalIcon weight="bold" className="size-5 opacity-60" />
        </button>
    )
}
