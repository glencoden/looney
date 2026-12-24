import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { WebsiteLayoutFrame } from './WebsiteLayoutFrame'

export const metadata: Metadata = { title: 'Website' }

export default function WebsiteLayout({ children }: { children: ReactNode }) {
    return <WebsiteLayoutFrame>{children}</WebsiteLayoutFrame>
}
