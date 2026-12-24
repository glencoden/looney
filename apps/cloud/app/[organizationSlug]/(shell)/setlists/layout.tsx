import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { SetlistsFrame } from './SetlistsFrame'

export const metadata: Metadata = { title: 'Setlists' }

export default function SetlistsLayout({ children }: { children: ReactNode }) {
    return <SetlistsFrame>{children}</SetlistsFrame>
}
