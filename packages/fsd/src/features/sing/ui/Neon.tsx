import type { ElementType, ReactNode } from 'react'
import { classes } from '../lib/classes'

const GLOW = {
    yellow: '[--neon:var(--color-yellow-400)]',
    pink: '[--neon:var(--color-pink-500)]',
}

/** A display line that glows. One per screen. */
export function Neon({
    as: Tag = 'p',
    glow = 'yellow',
    isFlickering = false,
    className,
    children,
}: {
    as?: ElementType
    glow?: keyof typeof GLOW
    isFlickering?: boolean
    className?: string
    children: ReactNode
}) {
    return (
        <Tag
            className={classes(
                'font-display leading-normal text-white [text-shadow:0_0_1px_#fff,0_0_8px_var(--neon),0_0_22px_var(--neon)]',
                GLOW[glow],
                isFlickering && 'motion-safe:animate-neon',
                className
            )}
        >
            {children}
        </Tag>
    )
}
