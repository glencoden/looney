export function initialsOf(label: string): string {
    const words = label.split(/[^\p{L}\p{N}]+/u).filter(Boolean)
    const [first = '', ...rest] = words
    const last = rest.at(-1)

    // An email's last word is its top-level domain, which tells nobody apart.
    const letters =
        last && !label.includes('@')
            ? [Array.from(first)[0], Array.from(last)[0]]
            : Array.from(first).slice(0, 2)

    return letters.join('').toUpperCase()
}
