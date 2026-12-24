'use client'

import { MembershipScope } from '@looney/fsd/entities/membership'
import { NotFoundState } from '@looney/fsd/shared/ui'
import { buttonVariants } from '@looney/ui/components/button'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import type { ReactNode } from 'react'

export default function OrganizationLayout({
    children,
}: {
    children: ReactNode
}) {
    const { organizationSlug } = useParams<{ organizationSlug: string }>()
    const router = useRouter()

    return (
        <MembershipScope
            organizationSlug={organizationSlug}
            onSignedOut={() => router.replace('/start')}
            missing={
                <main className="flex min-h-dvh flex-col items-center justify-center px-main">
                    <NotFoundState
                        action={
                            <Link
                                href="/start"
                                className={buttonVariants({
                                    variant: 'accent',
                                })}
                            >
                                To your organization
                            </Link>
                        }
                    />
                </main>
            }
        >
            {children}
        </MembershipScope>
    )
}
