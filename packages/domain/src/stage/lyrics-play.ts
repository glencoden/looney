import { parseLyrics, type LyricsLine } from '../catalog'
import {
    LYRICS_START,
    stepLyrics,
    type LyricsPlace,
    type StepDirection,
} from './lyrics-place'

const SONG_MS = 3 * 60 * 1000
const IDLE_MS = 10 * 1000

/** A song on the stage screen and how far it has come. */
export type LyricsPlay = {
    lines: readonly LyricsLine[]
    place: LyricsPlace
    /** Whether the song has moved since its start or its last reset. */
    firstStepAt: number | null
    lastStepAt: number | null
}

export function startLyrics(lyrics: string): LyricsPlay {
    return {
        lines: parseLyrics(lyrics),
        place: LYRICS_START,
        firstStepAt: null,
        lastStepAt: null,
    }
}

export function resetLyrics(play: LyricsPlay): LyricsPlay {
    return {
        ...play,
        place: LYRICS_START,
        firstStepAt: null,
        lastStepAt: null,
    }
}

/** At the end of the lyrics a step still shows that the song goes on. */
export function playStep(
    play: LyricsPlay,
    direction: StepDirection,
    at: number
): { play: LyricsPlay; hasMoved: boolean } {
    const place = stepLyrics(play.lines, play.place, direction)

    return {
        play: {
            ...play,
            place: place ?? play.place,
            firstStepAt: play.firstStepAt ?? at,
            lastStepAt: at,
        },
        hasMoved: place !== null,
    }
}

/**
 * When the stage screen goes back to the join code: after ten idle seconds, at
 * the earliest three minutes after the first step. The band calls the next
 * singer only later, and nobody says that a song is over. Null before the
 * first step.
 */
export function songOverAt({
    firstStepAt,
    lastStepAt,
}: LyricsPlay): number | null {
    return firstStepAt === null || lastStepAt === null
        ? null
        : Math.max(firstStepAt + SONG_MS, lastStepAt) + IDLE_MS
}
