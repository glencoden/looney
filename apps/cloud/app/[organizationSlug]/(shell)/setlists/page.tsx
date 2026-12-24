import { EmptyState, PageHeader } from '@looney/fsd/shared/ui'
import { PlaylistIcon } from '@phosphor-icons/react/dist/ssr'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Setlists' }

export default function SetlistsPage() {
    return (
        <>
            <PageHeader title="Setlists" />
            <EmptyState icon={PlaylistIcon} line="No setlists yet" />
        </>
    )
}
