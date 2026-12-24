import { SiteDocument } from '@/lib/SiteDocument'
import type { ReactNode } from 'react'

export default function EnglishLayout({ children }: { children: ReactNode }) {
    return <SiteDocument locale="en">{children}</SiteDocument>
}
