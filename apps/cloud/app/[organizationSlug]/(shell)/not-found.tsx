'use client'

import { NotFoundState } from '@looney/fsd/shared/ui'
import { buttonVariants } from '@looney/ui/components/button'
import Link from 'next/link'
import { useParams } from 'next/navigation'

export default function ShellNotFound() {
    const { organizationSlug } = useParams<{ organizationSlug: string }>()

    return (
        <NotFoundState
            action={
                <Link
                    href={`/${organizationSlug}/events`}
                    className={buttonVariants({ variant: 'accent' })}
                >
                    To the events
                </Link>
            }
        />
    )
}
