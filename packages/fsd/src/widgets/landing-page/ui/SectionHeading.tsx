import { cn } from '@looney/ui/lib/utils'
import type { ReactNode } from 'react'

/** A section's name, stuck on like a label. `className` gives it its colours. */
export function SectionHeading({
    id,
    className,
    children,
}: {
    id: string
    className?: string
    children: ReactNode
}) {
    return (
        <h2
            id={id}
            className={cn(
                'inline-block -rotate-2 border-4 border-black px-4 py-1 text-4xl leading-tight font-black uppercase shadow-brutal-lg lg:px-6 lg:text-6xl',
                className
            )}
        >
            {children}
        </h2>
    )
}
