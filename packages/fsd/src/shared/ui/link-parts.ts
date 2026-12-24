export type LinkPart = { text: string; href: string | null }

// A phone number starts with 0 or +. A dot ends it, or dates would match.
const LINK =
    /(?<url>(?:https?:\/\/|www\.)[^\s<>"]*[^\s<>".,;:!?)])|(?<email>[^\s@<>(),;:]+@[^\s@<>(),;:]+\.[a-z]{2,})|(?<phone>(?<![\d.,:/-])(?:\+|0)\d(?:[ ()/-]*\d){5,})/gi

function hrefOf({ url, email, phone }: Record<string, string | undefined>) {
    if (url) {
        return /^www\./i.test(url) ? `https://${url}` : url
    }

    if (email) {
        return `mailto:${email}`
    }

    // In +49 (0)171 the zero is dialled only without the country code.
    return `tel:${phone!.replace(/^(\+.*)\(0\)/, '$1').replace(/[^\d+]/g, '')}`
}

/** Splits text at the web addresses, email addresses and phone numbers in it. */
export function linkParts(text: string): LinkPart[] {
    const parts: LinkPart[] = []
    let end = 0

    for (const match of text.matchAll(LINK)) {
        if (match.index > end) {
            parts.push({ text: text.slice(end, match.index), href: null })
        }

        parts.push({ text: match[0], href: hrefOf(match.groups!) })
        end = match.index + match[0].length
    }

    if (end < text.length) {
        parts.push({ text: text.slice(end), href: null })
    }

    return parts
}

export function hasLinks(text: string): boolean {
    return linkParts(text).some(({ href }) => href !== null)
}
