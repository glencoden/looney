'use client'

import { cn } from '@looney/ui/lib/utils'
import type { ReactNode } from 'react'
import { useMembership } from '../../../entities/membership'
import type { AppLink } from '../../../shared/navigation'
import { PageHeader } from '../../../shared/ui'

const PARTS = [
    { segment: 'references', label: 'References' },
    { segment: 'messages', label: 'Messages' },
]

/** What an admin sees of the website, one part at a time. */
export function WebsiteFrame({
    part,
    Link,
    missing,
    children,
}: {
    /** The address below the screen. */
    part: string | null
    Link: AppLink
    /** Shown to a member who is not an admin. */
    missing: ReactNode
    children: ReactNode
}) {
    const { organization, role } = useMembership()

    if (role !== 'admin') {
        return missing
    }

    return (
        <>
            <PageHeader title="Website" />
            <nav
                aria-label="Website"
                className="mb-5 flex h-12 border-2 border-black bg-white text-black shadow-brutal-sm sm:w-fit"
            >
                {PARTS.map(({ segment, label }) => (
                    <Link
                        key={segment}
                        href={`/${organization.slug}/website/${segment}`}
                        aria-current={segment === part ? 'page' : undefined}
                        className={cn(
                            'flex flex-1 pressable-row items-center justify-center px-5 text-sm font-semibold',
                            segment === part && 'bg-accent hover:bg-accent'
                        )}
                    >
                        <span className="group-data-pending/link:animate-pulse">
                            {label}
                        </span>
                    </Link>
                ))}
            </nav>
            {children}
        </>
    )
}
