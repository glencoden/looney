'use client'

import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import { useEffect, useRef, type ReactNode } from 'react'

/**
 * A list beside the thing chosen from it. A phone shows one of the two. The
 * list stays mounted, so its search and place survive a visit to a detail: a
 * row with `data-last-chosen` is brought back into view.
 */
export function ListDetail({
    header,
    list,
    isListShown,
    idle,
    children,
}: {
    header: ReactNode
    list: ReactNode
    /** On a phone: the list rather than the detail. */
    isListShown: boolean
    /** Stands where the detail will, as long as nothing is chosen. */
    idle: string
    children: ReactNode
}) {
    const pane = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!isListShown) {
            return
        }

        // After the router has scrolled the new page to its top.
        const frame = requestAnimationFrame(() =>
            pane.current
                ?.querySelector('[data-last-chosen]')
                ?.scrollIntoView({ block: 'center' })
        )

        return () => cancelAnimationFrame(frame)
    }, [isListShown])

    return (
        <div className="lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-8">
            <div
                ref={pane}
                className={cn(
                    'lg:sticky lg:top-25 lg:flex lg:h-[calc(100dvh-8.5rem)] lg:flex-col',
                    !isListShown && 'max-lg:hidden'
                )}
            >
                {header}
                <div className="surface-paper min-h-0 border-2 border-black bg-white shadow-brutal lg:overflow-y-auto">
                    {list}
                </div>
            </div>
            <div className={cn('min-w-0', isListShown && 'max-lg:hidden')}>
                {isListShown ? (
                    <Text
                        strong
                        muted
                        className="flex h-[calc(100dvh-8.5rem)] items-center justify-center"
                    >
                        {idle}
                    </Text>
                ) : (
                    children
                )}
            </div>
        </div>
    )
}
