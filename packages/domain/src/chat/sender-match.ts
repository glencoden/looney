const wordsOf = (name: string) =>
    name
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .split(/[^\p{L}\p{N}]+/u)
        .filter((word) => word !== '')

/**
 * The person a sender most likely is, going by the names alone: the same name,
 * else the only one who shares its first word. Null when that leaves a doubt.
 */
export function suggestPerson<Person extends { name: string }>(
    senderName: string,
    people: readonly Person[]
): Person | null {
    const [first, ...rest] = wordsOf(senderName)

    if (first === undefined) {
        return null
    }

    const sameName = people.filter(
        ({ name }) => wordsOf(name).join(' ') === [first, ...rest].join(' ')
    )
    const sameFirstWord = people.filter(({ name }) => {
        const [theirFirst, ...theirRest] = wordsOf(name)

        // `Max M.` is Max Meyer, and not Max Schulz.
        return (
            theirFirst === first &&
            (rest.length === 0 ||
                theirRest.length === 0 ||
                theirRest.at(-1)!.startsWith(rest.at(-1)!))
        )
    })

    const candidates = sameName.length > 0 ? sameName : sameFirstWord

    return candidates.length === 1 ? candidates[0]! : null
}
