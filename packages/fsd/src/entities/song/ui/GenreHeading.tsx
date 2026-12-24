import { Text } from '@looney/ui/components/text'

/** Heads a genre's songs in a list on paper. */
export function GenreHeading({
    genre,
    count,
}: {
    genre: string
    count: number
}) {
    return (
        <div className="flex items-baseline justify-between gap-3 border-y-2 border-black bg-blue-100 px-4 py-1.5 group-first/genre:border-t-0">
            <Text
                variant="meta"
                as="h2"
                className="min-w-0 font-bold break-words"
            >
                {genre}
            </Text>
            <Text variant="meta" numeric>
                {count}
            </Text>
        </div>
    )
}
