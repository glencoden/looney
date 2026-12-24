'use client'

import { AppLink } from '@/lib/AppLink'
import { Board } from '@looney/fsd/features/board'
import { NotFoundState } from '@looney/fsd/shared/ui'
import { buttonVariants } from '@looney/ui/components/button'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'

export default function BoardPage() {
    const { organizationSlug, sessionId } = useParams<{
        organizationSlug: string
        sessionId: string
    }>()
    const router = useRouter()
    const sessions = `/${organizationSlug}/events/sessions`

    return (
        <Board
            key={sessionId}
            sessionId={sessionId}
            Link={AppLink}
            missing={
                <main className="flex min-h-dvh flex-col items-center justify-center px-main">
                    <NotFoundState
                        action={
                            <Link
                                href={sessions}
                                className={buttonVariants({
                                    variant: 'accent',
                                })}
                            >
                                To the sessions
                            </Link>
                        }
                    />
                </main>
            }
            onDeleted={() => router.replace(sessions)}
            onClose={() => router.push(`${sessions}/${sessionId}`)}
        />
    )
}
