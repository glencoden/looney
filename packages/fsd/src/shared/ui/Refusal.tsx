'use client'

import { cn } from '@looney/ui/lib/utils'
import { WarningIcon } from '@phosphor-icons/react'
import { refusalMessage } from '../convex'

/** Stands next to the control whose act failed. Shows nothing for `null`. */
export function Refusal({
    error,
    className,
}: {
    error: unknown
    className?: string
}) {
    if (error === null || error === undefined) {
        return null
    }

    return (
        <p
            role="alert"
            className={cn(
                'flex items-start gap-2 border-2 border-black bg-red-100 px-3 py-2 text-sm font-medium text-red-950',
                className
            )}
        >
            <WarningIcon weight="fill" className="mt-0.5 size-4 shrink-0" />
            <span className="min-w-0 break-words">{refusalMessage(error)}</span>
        </p>
    )
}
