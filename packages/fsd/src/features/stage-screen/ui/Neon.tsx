import { cn } from '@looney/ui/lib/utils'
import type { ElementType, ReactNode } from 'react'

/** A display line that glows like a sign over a bar. */
export function Neon({
    as: Tag = 'p',
    isFlickering = false,
    className,
    children,
}: {
    as?: ElementType
    isFlickering?: boolean
    className?: string
    children: ReactNode
}) {
    return (
        <Tag
            className={cn(
                'font-display leading-normal text-white [text-shadow:0_0_0.05em_#fff,0_0_0.25em_var(--color-pink-500),0_0_0.7em_var(--color-pink-500)]',
                isFlickering && 'motion-safe:animate-neon',
                className
            )}
        >
            {children}
        </Tag>
    )
}
