import type { ComponentProps } from 'react'
import { classes } from '../lib/classes'

const LOOK = {
    go: 'bg-accent text-black pressed:bg-yellow-200',
    calm: 'bg-white text-black pressed:bg-blue-100',
    stage: 'bg-blue-800 text-white pressed:bg-blue-700',
    danger: 'bg-destructive text-white pressed:bg-red-500',
}

const SIZE = {
    big: 'h-14 text-lg',
    /** The one act a screen or sheet is there for. */
    main: 'h-16 text-xl',
}

/** A button for a thumb. `className` must not set what a look or size sets. */
export function BigButton({
    look = 'go',
    size = 'big',
    className,
    ...props
}: ComponentProps<'button'> & {
    look?: keyof typeof LOOK
    size?: keyof typeof SIZE
}) {
    return (
        <button
            type="button"
            className={classes(
                'flex w-full shrink-0 touch-manipulation items-center justify-center gap-2 border-2 border-black px-4 font-bold whitespace-nowrap shadow-brutal outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:shadow-none pressed:translate-x-1 pressed:translate-y-1 pressed:shadow-none [&_svg]:size-5 [&_svg]:shrink-0',
                LOOK[look],
                SIZE[size],
                className
            )}
            {...props}
        />
    )
}
