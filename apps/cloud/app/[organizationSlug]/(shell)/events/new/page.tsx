'use client'

import { AppLink } from '@/lib/AppLink'
import { NewEvent } from '@looney/fsd/features/events'
import { useParams, useRouter } from 'next/navigation'

export default function NewEventPage() {
    const { organizationSlug } = useParams<{ organizationSlug: string }>()
    const router = useRouter()

    return (
        <NewEvent
            Link={AppLink}
            onCreated={(eventId) =>
                router.replace(`/${organizationSlug}/events/${eventId}`)
            }
        />
    )
}
