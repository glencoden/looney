'use client'

import { AppLink } from '@/lib/AppLink'
import { EventDetail } from '@looney/fsd/features/events'
import { EventSessions } from '@looney/fsd/features/sessions'
import { useParams, useRouter } from 'next/navigation'
import ShellNotFound from '../../not-found'

export default function EventPage() {
    const { organizationSlug, eventId } = useParams<{
        organizationSlug: string
        eventId: string
    }>()
    const router = useRouter()

    return (
        <EventDetail
            key={eventId}
            eventId={eventId}
            Link={AppLink}
            missing={<ShellNotFound />}
            onDeleted={() => router.replace(`/${organizationSlug}/events`)}
        >
            <EventSessions eventId={eventId} Link={AppLink} />
        </EventDetail>
    )
}
