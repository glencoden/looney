'use client'

import { AppLink } from '@/lib/AppLink'
import { Setlists } from '@looney/fsd/features/setlists'
import { useSelectedLayoutSegment } from 'next/navigation'
import type { ReactNode } from 'react'

export function SetlistsFrame({ children }: { children: ReactNode }) {
    return (
        <Setlists chosen={useSelectedLayoutSegment()} Link={AppLink}>
            {children}
        </Setlists>
    )
}
