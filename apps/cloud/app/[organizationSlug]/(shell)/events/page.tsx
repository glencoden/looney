import { EmptyState, PageHeader } from '@looney/fsd/shared/ui'
import { CalendarDotsIcon } from '@phosphor-icons/react/dist/ssr'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Events' }

export default function EventsPage() {
    return (
        <>
            <PageHeader title="Events" />
            <EmptyState icon={CalendarDotsIcon} line="No events yet" />
        </>
    )
}
