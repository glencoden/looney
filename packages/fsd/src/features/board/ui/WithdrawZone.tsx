import { cn } from '@looney/ui/lib/utils'
import { TrashIcon } from '@phosphor-icons/react'
import type { Ref } from 'react'

/** Lies over the foot of the board while a lip that can be withdrawn is held. */
export function WithdrawZone({
    ref,
    isShown,
    isTarget,
}: {
    ref: Ref<HTMLDivElement>
    isShown: boolean
    isTarget: boolean
}) {
    return (
        <div
            ref={ref}
            aria-hidden={!isShown}
            className={cn(
                'pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-center justify-center gap-3 border-t-4 border-black bg-red-900 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-lg font-bold text-white transition-transform duration-150',
                !isShown && 'invisible translate-y-full',
                isTarget && 'bg-red-500 text-black'
            )}
        >
            <TrashIcon
                weight={isTarget ? 'fill' : 'bold'}
                className={cn('size-6', isTarget && 'size-8')}
            />
            {isTarget ? 'Delete?' : 'Withdraw'}
        </div>
    )
}
