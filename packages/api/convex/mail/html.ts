const ESCAPES: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
}

function escapeHtml(text: string): string {
    return text.replace(/[&<>"]/g, (character) => ESCAPES[character]!)
}

/** Paragraphs are parted by a blank line. One that is only an address becomes a link. */
export function mailHtml(text: string): string {
    return text
        .split(/\n{2,}/)
        .map((paragraph) => {
            const content = escapeHtml(paragraph.trim()).replace(/\n/g, '<br>')

            return /^https?:\/\/\S+$/.test(content)
                ? `<p><a href="${content}">${content}</a></p>`
                : `<p>${content}</p>`
        })
        .join('\n')
}
