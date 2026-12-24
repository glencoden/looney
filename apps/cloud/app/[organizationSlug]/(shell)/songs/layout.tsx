import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { SongsFrame } from './SongsFrame'

export const metadata: Metadata = { title: 'Songs' }

export default function SongsLayout({ children }: { children: ReactNode }) {
    return <SongsFrame>{children}</SongsFrame>
}
