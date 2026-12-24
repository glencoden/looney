import { SiteDocument } from '@/lib/SiteDocument'
import type { ReactNode } from 'react'

export default function GermanLayout({ children }: { children: ReactNode }) {
    return <SiteDocument locale="de">{children}</SiteDocument>
}
