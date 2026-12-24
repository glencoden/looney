import { classes } from '../lib/classes'
import { WarningIcon } from './icons'
import type { ReactNode } from 'react'
import { failureText } from '../model/failure-text'
import { useTexts } from '../model/dictionary'

/** What the session turned down, next to the control that asked. */
export function FailureNote({
    error,
    className,
}: {
    error: unknown
    className?: string
}) {
    const texts = useTexts()

    if (error === null || error === undefined) {
        return null
    }

    return (
        <p
            role="alert"
            className={classes(
                'flex items-start gap-2 border-2 border-black bg-red-100 px-3 py-2 text-sm font-medium text-red-950',
                className
            )}
        >
            <WarningIcon className="mt-0.5 size-4 shrink-0" />
            <span className="min-w-0 break-words">
                {failureText(error, texts)}
            </span>
        </p>
    )
}

/** Something to know before acting, on paper. */
export function Hint({
    icon,
    children,
    className,
}: {
    icon: ReactNode
    children: ReactNode
    className?: string
}) {
    return (
        <p
            className={classes(
                'flex items-start gap-2 border-2 border-black bg-yellow-200 px-3 py-2 text-sm font-medium text-black [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0',
                className
            )}
        >
            {icon}
            <span className="min-w-0 break-words">{children}</span>
        </p>
    )
}
