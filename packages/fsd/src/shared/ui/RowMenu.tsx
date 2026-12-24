'use client'

import { Button } from '@looney/ui/components/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@looney/ui/components/dropdown-menu'
import { DotsThreeVerticalIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'

export function RowMenu({
    label,
    children,
}: {
    label: string
    children: ReactNode
}) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={
                    <Button
                        variant="ghost"
                        size="icon"
                        className="-mr-2"
                        aria-label={label}
                    />
                }
            >
                <DotsThreeVerticalIcon weight="bold" className="size-5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
                {children}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
