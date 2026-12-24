'use client'

import { AppLink } from '@/lib/AppLink'
import { NewSetlist } from '@looney/fsd/features/setlists'
import { useParams, useRouter } from 'next/navigation'
import ShellNotFound from '../../not-found'

export default function NewSetlistPage() {
    const { organizationSlug } = useParams<{ organizationSlug: string }>()
    const router = useRouter()

    return (
        <NewSetlist
            Link={AppLink}
            missing={<ShellNotFound />}
            onCreated={(setlistId) =>
                router.replace(`/${organizationSlug}/setlists/${setlistId}`)
            }
        />
    )
}
