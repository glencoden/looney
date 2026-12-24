import { splitAtMatches } from './search-match'

export function Highlight({ text, search }: { text: string; search: string }) {
    return splitAtMatches(text, search).map((part, index) =>
        part.isMatch ? (
            <mark key={index} className="bg-accent text-accent-foreground">
                {part.text}
            </mark>
        ) : (
            part.text
        )
    )
}
