import { Button } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import { useState } from 'react'

/** Lines are kept. A long text is cut until all of it is asked for. */
export function MessageText({ text }: { text: string }) {
    const [isWhole, setIsWhole] = useState(false)
    const isLong = text.length > 700 || text.split('\n').length > 12

    return (
        <div>
            <Text
                className={cn(
                    'max-w-prose wrap-anywhere whitespace-pre-line',
                    isLong && !isWhole && 'line-clamp-8'
                )}
            >
                {text}
            </Text>
            {isLong && (
                <Button
                    variant="ghost"
                    className="-ml-3 px-3"
                    aria-expanded={isWhole}
                    onClick={() => setIsWhole(!isWhole)}
                >
                    {isWhole ? 'Show less' : 'Show all'}
                </Button>
            )}
        </div>
    )
}
