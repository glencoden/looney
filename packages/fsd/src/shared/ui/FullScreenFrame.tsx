'use client'

import { Button } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import { XIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'

/** A screen without the shell. It fills the display and its body scrolls. */
export function FullScreenFrame({
    title,
    controls,
    onClose,
    children,
}: {
    title: string
    controls?: ReactNode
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
                    <Text
                        variant="heading"
                        as="h1"
                        className="min-w-0 flex-1 truncate"
                    >
                        {title}
                    </Text>
                    {controls && (
                        <div className="flex shrink-0 items-center gap-3">
                            {controls}
                        </div>
                    )}
                </div>
            </header>
            <main className="min-h-0 flex-1 overflow-y-auto pt-5 px-shell pb-[calc(2rem+env(safe-area-inset-bottom))]">
                {children}
            </main>
        </div>
    )
}
