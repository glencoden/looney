'use client'

import { AppLink } from '@/lib/AppLink'
import { EditSong } from '@looney/fsd/features/songs'
import { useParams, useRouter } from 'next/navigation'
import ShellNotFound from '../../../not-found'

export default function EditSongPage() {
    const { organizationSlug, songId } = useParams<{
        organizationSlug: string
        songId: string
    }>()
    const router = useRouter()

    return (
        <EditSong
            songId={songId}
            Link={AppLink}
            missing={<ShellNotFound />}
            onSaved={() =>
                router.replace(`/${organizationSlug}/songs/${songId}`)
            }
        />
    )
}
