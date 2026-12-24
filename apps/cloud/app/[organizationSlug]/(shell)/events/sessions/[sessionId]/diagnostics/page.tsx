'use client'

import { AppLink } from '@/lib/AppLink'
import { StageDiagnostics } from '@looney/fsd/features/stage-diagnostics'
import { useParams } from 'next/navigation'
import ShellNotFound from '../../../../not-found'

export default function StageDiagnosticsPage() {
    const { sessionId } = useParams<{ sessionId: string }>()

    return (
        <StageDiagnostics
            key={sessionId}
            sessionId={sessionId}
            Link={AppLink}
            missing={<ShellNotFound />}
        />
    )
}
