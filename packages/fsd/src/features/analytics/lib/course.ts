const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE

/** Longer than any break between two sets. */
const QUIET_MS = 3 * HOUR

/** A session from its first sign-up or call to its last. */
export type Course = {
    from: number
    until: number
    signUps: number[]
    calls: number[]
    /** Sign-ups and calls hours away from all the others, which are left out. */
    strays: number
}

/** Both lists in order. Null where nothing happened. */
export function courseOf(signUps: number[], calls: number[]): Course | null {
    const stretches: number[][] = []

    for (const time of [...signUps, ...calls].sort((a, b) => a - b)) {
        const stretch = stretches.at(-1)

        if (stretch && time - stretch.at(-1)! <= QUIET_MS) {
            stretch.push(time)
        } else {
            stretches.push([time])
        }
    }

    if (stretches.length === 0) {
        return null
    }

    const main = stretches.reduce((longest, stretch) =>
        stretch.length > longest.length ? stretch : longest
    )
    const from = main[0]!
    const until = Math.max(main.at(-1)!, from + MINUTE)
    const isIn = (time: number) => time >= from && time <= until

    return {
        from,
        until,
        signUps: signUps.filter(isIn),
        calls: calls.filter(isIn),
        strays: signUps.length + calls.length - main.length,
    }
}

export const countUntil = (times: readonly number[], moment: number) =>
    times.filter((time) => time <= moment).length

/**
 * The count of what has happened so far as an SVG path in a square of 100, a
 * step up at every time.
 */
export function stepPath(
    times: readonly number[],
    { from, until }: Pick<Course, 'from' | 'until'>,
    top: number
): string {
    const x = (time: number) =>
        Number((((time - from) / (until - from)) * 100).toFixed(2))
    const y = (count: number) => Number((100 - (count / top) * 100).toFixed(2))

    return [
        `M0 ${y(0)}`,
        ...times.map((time, index) => `H${x(time)}V${y(index + 1)}`),
        'H100',
    ].join('')
}

/** Round times of the clock, few enough for a phone. */
export function clockTicks({
    from,
    until,
}: Pick<Course, 'from' | 'until'>): number[] {
    const step =
        [
            MINUTE,
            5 * MINUTE,
            15 * MINUTE,
            HOUR / 2,
            HOUR,
            2 * HOUR,
            3 * HOUR,
        ].find((candidate) => (until - from) / candidate <= 5) ?? 6 * HOUR
    const ticks: number[] = []

    for (
        let tick = Math.ceil(from / step) * step;
        tick <= until;
        tick += step
    ) {
        ticks.push(tick)
    }

    return ticks
}
