'use client'

import type { AppLink as AppLinkComponent } from '@looney/fsd/shared/navigation'
import Link, { useLinkStatus } from 'next/link'
import type { ComponentProps, ReactNode } from 'react'

function PendingGroup({ children }: { children: ReactNode }) {
    const { pending } = useLinkStatus()

    return (
        <span
            data-pending={pending || undefined}
            className="group/link contents"
        >
            {children}
        </span>
    )
}

/**
 * Prefetches the whole screen, which is only its static frame: the data
 * arrives over the live queries.
 */
export const AppLink: AppLinkComponent = ({
    children,
    ...props
}: ComponentProps<'a'> & { href: string }) => (
    <Link prefetch {...props}>
        <PendingGroup>{children}</PendingGroup>
    </Link>
)
