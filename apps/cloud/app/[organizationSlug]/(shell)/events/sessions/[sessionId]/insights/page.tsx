'use client'

import { AppLink } from '@/lib/AppLink'
import { SessionInsights } from '@looney/fsd/features/analytics'
import { useParams } from 'next/navigation'
import ShellNotFound from '../../../../not-found'

export default function SessionInsightsPage() {
    const { sessionId } = useParams<{ sessionId: string }>()

    return (
        <SessionInsights
            key={sessionId}
            sessionId={sessionId}
            Link={AppLink}
            missing={<ShellNotFound />}
        />
    )
}
