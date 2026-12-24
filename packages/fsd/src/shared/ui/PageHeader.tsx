import { Text } from '@looney/ui/components/text'
import type { ReactNode } from 'react'

export function PageHeader({
    title,
    actions,
}: {
    title: string
    actions?: ReactNode
}) {
    return (
        <header className="mb-5 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-3 lg:mb-6">
            <Text variant="title" className="min-w-0 break-words">
                {title}
            </Text>
            {actions && (
                <div className="flex flex-wrap items-center gap-3">
                    {actions}
                </div>
            )}
        </header>
    )
}
