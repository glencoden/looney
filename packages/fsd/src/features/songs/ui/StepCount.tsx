import { countSteps } from '@looney/domain/catalog'
import { Text } from '@looney/ui/components/text'

/** Notes on stage take one step each, so a changed number stands out. */
export function StepCount({
    lyrics,
    savedLyrics,
}: {
    lyrics: string
    savedLyrics: string
}) {
    const count = countSteps(lyrics)
    const saved = countSteps(savedLyrics)
    const isChanged = saved > 0 && count !== saved

    return (
        <Text variant="support" strong numeric role="status">
            <span
                className={
                    isChanged
                        ? 'bg-accent px-1 text-accent-foreground'
                        : undefined
                }
            >
                {count} {count === 1 ? 'step' : 'steps'}
                {isChanged && `, ${saved} before`}
            </span>
        </Text>
    )
}
