import { Card } from '@looney/ui/components/card'
import { Text } from '@looney/ui/components/text'
import type { Icon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'

export function EmptyState({
    icon: IconComponent,
    line,
    action,
}: {
    icon: Icon
    line: string
    action?: ReactNode
}) {
    return (
        <Card className="items-center gap-5 px-6 py-12 text-center lg:py-16">
            <span
                aria-hidden
                className="flex size-14 -rotate-6 items-center justify-center border-2 border-black bg-accent text-accent-foreground shadow-brutal-sm"
            >
                <IconComponent weight="bold" className="size-7" />
            </span>
            <Text strong>{line}</Text>
            {action}
        </Card>
    )
}
