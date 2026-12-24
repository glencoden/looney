'use client'

import { AppLink } from '@/lib/AppLink'
import { NewSession } from '@looney/fsd/features/sessions'
import { useParams, useRouter, useSearchParams } from 'next/navigation'

export default function NewSessionPage() {
    const { organizationSlug } = useParams<{ organizationSlug: string }>()
    const router = useRouter()

    return (
        <NewSession
            eventId={useSearchParams().get('event')}
            Link={AppLink}
            onCreated={(sessionId) =>
                router.replace(
                    `/${organizationSlug}/events/sessions/${sessionId}`
                )
            }
        />
    )
}
