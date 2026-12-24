import { EmptyState, PageHeader } from '@looney/fsd/shared/ui'
import { MusicNotesIcon } from '@phosphor-icons/react/dist/ssr'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Songs' }

export default function SongsPage() {
    return (
        <>
            <PageHeader title="Songs" />
            <EmptyState icon={MusicNotesIcon} line="No songs yet" />
        </>
    )
}
