'use client'

import { AppLink } from '@/lib/AppLink'
import { Songs } from '@looney/fsd/features/songs'
import { useSelectedLayoutSegment } from 'next/navigation'
import type { ReactNode } from 'react'

export function SongsFrame({ children }: { children: ReactNode }) {
    return (
        <Songs chosen={useSelectedLayoutSegment()} Link={AppLink}>
            {children}
        </Songs>
    )
}
