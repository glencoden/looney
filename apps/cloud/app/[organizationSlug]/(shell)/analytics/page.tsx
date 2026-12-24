import { EmptyState, PageHeader } from '@looney/fsd/shared/ui'
import { ChartBarIcon } from '@phosphor-icons/react/dist/ssr'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Analytics' }

export default function AnalyticsPage() {
    return (
        <>
            <PageHeader title="Analytics" />
            <EmptyState icon={ChartBarIcon} line="Nothing sung yet" />
        </>
    )
}
