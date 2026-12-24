import {
    addTallies,
    callsIn,
    shareOf,
    signUpsIn,
    type LipTally,
} from '@looney/domain/analytics'
import type { RankMeasure } from './view'

/** Null where there is nothing to measure. */
export const MEASURE: Record<RankMeasure, (lips: LipTally) => number | null> = {
    'sign-ups': signUpsIn,
    called: callsIn,
    ratio: (lips) => shareOf(callsIn(lips), signUpsIn(lips)),
    'not-called': ({ notCalled }) => notCalled,
}

type Counted = { lips: LipTally }

/** Equals go by sign-ups, and what cannot be measured goes last. */
export function rankBy<Entry extends Counted>(
    entries: readonly Entry[],
    sort: RankMeasure,
    isAscending: boolean
): Entry[] {
    const direction = isAscending ? 1 : -1

    return [...entries].sort((a, b) => {
        const [left, right] = [MEASURE[sort](a.lips), MEASURE[sort](b.lips)]

        if (left === null || right === null) {
            return Number(left === null) - Number(right === null)
        }

        return (
            direction * (left - right) || signUpsIn(b.lips) - signUpsIn(a.lips)
        )
    })
}

export function tallyByGenre(
    songs: readonly (Counted & { genre: string })[]
): { genre: string; songs: number; lips: LipTally }[] {
    const genres = new Map<string, { songs: number; lips: LipTally }>()

    for (const { genre, lips } of songs) {
        const sum = genres.get(genre)

        genres.set(genre, {
            songs: (sum?.songs ?? 0) + 1,
            lips: sum ? addTallies(sum.lips, lips) : lips,
        })
    }

    return [...genres].map(([genre, sum]) => ({ genre, ...sum }))
}
