'use client'

import { AppLink } from '@/lib/AppLink'
import { SongDetail } from '@looney/fsd/features/songs'
import { useParams, useRouter } from 'next/navigation'
import ShellNotFound from '../../not-found'

export default function SongPage() {
    const { organizationSlug, songId } = useParams<{
        organizationSlug: string
        songId: string
    }>()
    const router = useRouter()

    return (
        <SongDetail
            key={songId}
            songId={songId}
            Link={AppLink}
            missing={<ShellNotFound />}
            onArchived={() => router.replace(`/${organizationSlug}/songs`)}
        />
    )
}
