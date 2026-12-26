import { Button } from '@looney/ui/components/button'
import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'
import { useState, type ComponentProps } from 'react'

const CUT = {
    8: { className: 'line-clamp-8', maxLines: 12, maxLetters: 700 },
    3: { className: 'line-clamp-3', maxLines: 4, maxLetters: 240 },
}

/** Lines are kept. A long text is cut until all of it is asked for. */
export function LongText({
    text,
    lines = 8,
    className,
    ...props
}: Omit<ComponentProps<typeof Text>, 'children'> & {
    text: string
    /** What is shown of a long text. */
    lines?: keyof typeof CUT
}) {
    const [isWhole, setIsWhole] = useState(false)
    const cut = CUT[lines]
    const isLong =
        text.length > cut.maxLetters || text.split('\n').length > cut.maxLines

    return (
        <div className="min-w-0">
            <Text
                className={cn(
                    'max-w-prose wrap-anywhere whitespace-pre-line',
                    isLong && !isWhole && cut.className,
                    className
                )}
                {...props}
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
