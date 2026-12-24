import { Text } from '@looney/ui/components/text'
import type { ReactNode } from 'react'

export function NotFoundState({ action }: { action: ReactNode }) {
    return (
        <div className="flex flex-col items-center gap-6 py-16 text-center">
            <Text
                variant="display"
                aria-hidden
                className="animate-flicker-secondary px-8 text-7xl"
            >
                404
            </Text>
            <Text variant="heading" as="h1">
                This page does not exist
            </Text>
            {action}
        </div>
    )
}
