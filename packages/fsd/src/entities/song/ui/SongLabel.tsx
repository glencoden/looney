import { Text } from '@looney/ui/components/text'
import { Highlight } from '../../../shared/ui'

/** The artist comes first, since songs are sorted by it. */
export function SongLabel({
    song: { artist, title },
    search = '',
}: {
    song: { artist: string; title: string }
    search?: string
}) {
    return (
        <span className="block min-w-0">
            <Text
                as="span"
                variant="meta"
                className="block break-words opacity-75"
            >
                <Highlight text={artist} search={search} />
            </Text>
            <Text
                as="span"
                variant="support"
                strong
                className="block break-words"
            >
                <Highlight text={title} search={search} />
            </Text>
        </span>
    )
}
