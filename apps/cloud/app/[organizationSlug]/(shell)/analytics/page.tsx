'use client'

import { AppLink } from '@/lib/AppLink'
import { Analytics } from '@looney/fsd/features/analytics'
import { useSearchParams } from 'next/navigation'

export default function AnalyticsPage() {
    return (
        <Analytics
            search={useSearchParams().toString()}
            // The address alone changes, without asking the server for a page.
            onSearch={(search) =>
                window.history.replaceState(
                    null,
                    '',
                    search === '' ? window.location.pathname : `?${search}`
                )
            }
            Link={AppLink}
        />
    )
}
