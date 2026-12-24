'use client'

import { AppLink } from '@/lib/AppLink'
import { WEBSITE_URL } from '@/lib/website-url'
import { SetlistDetail } from '@looney/fsd/features/setlists'
import { useParams, useRouter } from 'next/navigation'
import ShellNotFound from '../../not-found'

export default function SetlistPage() {
    const { organizationSlug, setlistId } = useParams<{
        organizationSlug: string
        setlistId: string
    }>()
    const router = useRouter()

    return (
        <SetlistDetail
            key={setlistId}
            setlistId={setlistId}
            websiteUrl={WEBSITE_URL}
            Link={AppLink}
            missing={<ShellNotFound />}
            onArchived={() => router.replace(`/${organizationSlug}/setlists`)}
        />
    )
}
