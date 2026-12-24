import { Text } from '@looney/ui/components/text'
import { cn } from '@looney/ui/lib/utils'

/** Called and not called wear the same colours in every chart. */
export const CALLED_LEGEND = [
    { label: 'Called', color: 'bg-blue-700' },
    { label: 'Not called', color: 'bg-blue-400' },
]

export function Legend({
    entries,
}: {
    entries: { label: string; color: string }[]
}) {
    return (
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {entries.map(({ label, color }) => (
                <li key={label} className="flex items-center gap-1.5">
                    <span aria-hidden className={cn('size-2.5', color)} />
                    <Text as="span" variant="meta">
                        {label}
                    </Text>
                </li>
            ))}
        </ul>
    )
}
