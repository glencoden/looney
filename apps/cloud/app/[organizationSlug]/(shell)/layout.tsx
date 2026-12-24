'use client'

import { AppLink } from '@/lib/AppLink'
import { AppShell } from '@looney/fsd/widgets/app-shell'
import logo from '@looney/ui/assets/logo-white.png'
import Image from 'next/image'
import { useParams, usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

export default function ShellLayout({ children }: { children: ReactNode }) {
    const { organizationSlug } = useParams<{ organizationSlug: string }>()

    return (
        <AppShell
            organizationSlug={organizationSlug}
            pathname={usePathname()}
            Link={AppLink}
            logo={
                <Image
                    src={logo}
                    alt=""
                    className="h-10 w-auto"
                    loading="eager"
                />
            }
        >
            {children}
        </AppShell>
    )
}
