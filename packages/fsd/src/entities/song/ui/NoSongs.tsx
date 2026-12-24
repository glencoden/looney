import { Text } from '@looney/ui/components/text'

/** Stands in a list of songs that has no row to show. */
export function NoSongs({ search }: { search: string }) {
    const sought = search.trim()

    return (
        <Text variant="support" strong className="px-4 py-6 break-words">
            {sought === '' ? 'No songs yet' : `No song matches “${sought}”`}
        </Text>
    )
}
