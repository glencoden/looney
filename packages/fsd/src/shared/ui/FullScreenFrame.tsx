'use client'

import { Button } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import { XIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'

/** A screen without the shell. It fills the display and its body scrolls. */
export function FullScreenFrame({
    title,
    detail,
    controls,
    isBodyFixed = false,
    onClose,
    children,
}: {
    title: string
    /** One line under the title, for what changes by itself. */
    detail?: ReactNode
    controls?: ReactNode
    /** The body scrolls its own parts, and sets its gutter and safe areas. */
    isBodyFixed?: boolean
    onClose: () => void
    children: ReactNode
}) {
    return (
        <div className="flex h-dvh flex-col">
            <header className="shrink-0 border-b-4 border-black bg-sidebar pt-[env(safe-area-inset-top)] text-sidebar-foreground">
                <div className="flex h-16 items-center gap-3 px-shell">
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Close"
                        className="-ml-3"
                        onClick={onClose}
                    >
                        <XIcon weight="bold" className="size-5" />
                    </Button>
                    <div className="min-w-0 flex-1">
                        <Text variant="heading" as="h1" className="truncate">
                            {title}
                        </Text>
                        {detail}
                    </div>
                    {controls && (
                        <div className="flex shrink-0 items-center gap-3">
                            {controls}
                        </div>
                    )}
                </div>
            </header>
            <main
                className={cn(
                    'min-h-0 flex-1',
                    isBodyFixed
                        ? 'overflow-hidden'
                        : 'overflow-y-auto pt-5 px-shell pb-[calc(2rem+env(safe-area-inset-bottom))]'
                )}
            >
                {children}
            </main>
        </div>
    )
}
