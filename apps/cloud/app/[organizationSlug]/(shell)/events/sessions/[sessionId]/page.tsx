'use client'

import { AppLink } from '@/lib/AppLink'
import { SING_URL } from '@/lib/sing-url'
import { SessionDetail } from '@looney/fsd/features/sessions'
import { useParams, useRouter } from 'next/navigation'
import ShellNotFound from '../../../not-found'

export default function SessionPage() {
    const { organizationSlug, sessionId } = useParams<{
        organizationSlug: string
        sessionId: string
    }>()
    const router = useRouter()

    return (
        <SessionDetail
            key={sessionId}
            sessionId={sessionId}
            singUrl={SING_URL}
            Link={AppLink}
            missing={<ShellNotFound />}
            onDeleted={() =>
                router.replace(`/${organizationSlug}/events/sessions`)
            }
        />
    )
}
