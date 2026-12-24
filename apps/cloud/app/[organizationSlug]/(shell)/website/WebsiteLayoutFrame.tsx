'use client'

import { AppLink } from '@/lib/AppLink'
import { WebsiteFrame } from '@looney/fsd/widgets/website'
import { useSelectedLayoutSegment } from 'next/navigation'
import type { ReactNode } from 'react'
import ShellNotFound from '../not-found'

export function WebsiteLayoutFrame({ children }: { children: ReactNode }) {
    return (
        <WebsiteFrame
            part={useSelectedLayoutSegment()}
            Link={AppLink}
            missing={<ShellNotFound />}
        >
            {children}
        </WebsiteFrame>
    )
}
