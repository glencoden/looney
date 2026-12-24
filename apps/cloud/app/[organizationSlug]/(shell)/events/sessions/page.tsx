import { AppLink } from '@/lib/AppLink'
import { Sessions } from '@looney/fsd/features/sessions'
import type { Metadata } from 'next'

export const metadata: Metadata = {
    title: { absolute: 'Sessions · Looney Cloud' },
}

export default function SessionsPage() {
    return <Sessions Link={AppLink} />
}
