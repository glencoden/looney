'use client'

import { AppLink } from '@/lib/AppLink'
import { EventHistory } from '@looney/fsd/features/events'
import { useParams } from 'next/navigation'
import ShellNotFound from '../../../not-found'

export default function EventHistoryPage() {
    const { eventId } = useParams<{ eventId: string }>()

    return (
        <EventHistory
            key={eventId}
            eventId={eventId}
            Link={AppLink}
            missing={<ShellNotFound />}
        />
    )
}
