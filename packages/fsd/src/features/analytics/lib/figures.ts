const MINUTE = 60 * 1000

/** `0 min`, `35 min`, `2 h`, `2 h 5 min`. */
export function minutesLabel(ms: number): string {
    const minutes = Math.round(ms / MINUTE)
    const hours = Math.floor(minutes / 60)
    const rest = minutes % 60

    return [
        hours > 0 && `${hours} h`,
        (rest > 0 || hours === 0) && `${rest} min`,
    ]
        .filter(Boolean)
        .join(' ')
}

/** `–` where there is nothing to have a share of. */
export const percentLabel = (share: number | null) =>
    share === null ? '–' : `${Math.round(share * 100)}%`

export const countLabel = (count: number) => count.toLocaleString('en-GB')

/** Even steps from 0 to at least `max`, three or four of them. */
export function axisTicks(max: number, isWhole: boolean): number[] {
    const rough = Math.max(max, isWhole ? 1 : 0.1) / 4
    const magnitude = 10 ** Math.floor(Math.log10(rough))
    const step = Math.max(
        isWhole ? 1 : 0,
        magnitude * [1, 2, 5, 10].find((factor) => factor * magnitude >= rough)!
    )

    return Array.from(
        { length: Math.ceil(max / step - 1e-9) + 1 },
        (_, index) => Number((index * step).toPrecision(6))
    )
}
