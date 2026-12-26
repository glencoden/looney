'use client'

import { Skeleton } from '@looney/ui/components/skeleton'
import type { ReactNode } from 'react'
import { useMembershipIfLoaded } from '../../../entities/membership'
import type { AppLink } from '../../../shared/navigation'
import { NAVIGATION } from '../model/navigation'
import { NavigationLink } from './NavigationLink'
import { OrganizationMenu } from './OrganizationMenu'
import { ScreenPending } from './ScreenPending'
import { UserMenu } from './UserMenu'

const MAIN_ID = 'main-content'

/** Renders inside a `MembershipScope`. */
export function AppShell({
    organizationSlug,
    pathname,
    Link,
    logo,
    children,
}: {
    organizationSlug: string
    pathname: string
    Link: AppLink
    logo: ReactNode
    children: ReactNode
}) {
    const membership = useMembershipIfLoaded()
    const hrefOf = (segment: string) => `/${organizationSlug}/${segment}`

    return (
        <div className="flex min-h-dvh flex-col">
            <a
                href={`#${MAIN_ID}`}
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-30 focus:border-2 focus:border-black focus:bg-accent focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-accent-foreground"
            >
                Skip to content
            </a>
            <header className="sticky top-0 z-20 border-b-4 border-sidebar-border bg-sidebar pt-[env(safe-area-inset-top)] text-sidebar-foreground">
                <div className="flex h-16 items-center gap-2 px-shell">
                    <Link
                        href={hrefOf('events')}
                        aria-label="Events"
                        className="flex h-11 shrink-0 items-center outline-none focus-visible:ring-2 focus-visible:ring-ring active:opacity-70"
                    >
                        {logo}
                    </Link>
                    <div className="flex min-w-0 flex-1">
                        <div className="flex min-w-0 lg:hidden">
                            {membership ? (
                                <OrganizationMenu
                                    membership={membership}
                                    Link={Link}
                                />
                            ) : (
                                <Skeleton className="ml-3 h-6 w-36" />
                            )}
                        </div>
                    </div>
                    {membership ? (
                        <UserMenu user={membership.user} />
                    ) : (
                        <Skeleton className="my-1.5 ml-1.5 size-8" />
                    )}
                </div>
            </header>
            <div className="flex-1 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)]">
                <div className="z-10 border-sidebar-border bg-sidebar text-sidebar-foreground max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:transform-gpu max-lg:border-t-4 max-lg:pr-[env(safe-area-inset-right)] max-lg:pb-[env(safe-area-inset-bottom)] max-lg:pl-[env(safe-area-inset-left)] lg:border-r-4">
                    <div className="lg:sticky lg:top-17 lg:flex lg:h-[calc(100dvh-4.25rem)] lg:flex-col">
                        <nav
                            aria-label="Main"
                            className="max-lg:grid max-lg:h-16 max-lg:auto-cols-fr max-lg:grid-flow-col lg:flex lg:flex-1 lg:flex-col lg:gap-2 lg:overflow-y-auto lg:p-4"
                        >
                            {NAVIGATION.map((item) => (
                                <NavigationLink
                                    key={item.segment}
                                    item={item}
                                    href={hrefOf(item.segment)}
                                    pathname={pathname}
                                    Link={Link}
                                />
                            ))}
                        </nav>
                        <div className="border-t-4 border-sidebar-border p-2 max-lg:hidden">
                            {membership ? (
                                <OrganizationMenu
                                    membership={membership}
                                    Link={Link}
                                    opens="up"
                                />
                            ) : (
                                <Skeleton className="m-3 h-6 w-36" />
                            )}
                        </div>
                    </div>
                </div>
                <main
                    id={MAIN_ID}
                    tabIndex={-1}
                    className="w-full max-w-6xl pt-5 px-shell pb-[calc(6.5rem+env(safe-area-inset-bottom))] outline-none lg:pt-8 lg:pb-16"
                >
                    {membership ? children : <ScreenPending />}
                </main>
            </div>
        </div>
    )
}
