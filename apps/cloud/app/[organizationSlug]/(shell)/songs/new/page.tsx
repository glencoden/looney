'use client'

import { AppLink } from '@/lib/AppLink'
import { NewSong } from '@looney/fsd/features/songs'
import { useParams, useRouter } from 'next/navigation'
import ShellNotFound from '../../not-found'

export default function NewSongPage() {
    const { organizationSlug } = useParams<{ organizationSlug: string }>()
    const router = useRouter()

    return (
        <NewSong
            Link={AppLink}
            missing={<ShellNotFound />}
            onSaved={(songId) =>
                router.replace(`/${organizationSlug}/songs/${songId}`)
            }
        />
    )
}
