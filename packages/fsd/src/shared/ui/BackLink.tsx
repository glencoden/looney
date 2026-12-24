'use client'

import { buttonVariants } from '@looney/ui/components/button'
import { cn } from '@looney/ui/lib/utils'
import { ArrowLeftIcon } from '@phosphor-icons/react'
import type { AppLink } from '../navigation'

export function BackLink({
    href,
    label,
    Link,
    className,
}: {
    href: string
    /** Where it leads, such as `Songs`. */
    label: string
    Link: AppLink
    className?: string
}) {
    return (
        <Link
            href={href}
            className={cn(
                buttonVariants({ variant: 'ghost' }),
                'mb-2 -ml-3 px-3',
                className
            )}
        >
            <ArrowLeftIcon weight="bold" />
            <span className="group-data-pending/link:animate-pulse">
                {label}
            </span>
        </Link>
    )
}
