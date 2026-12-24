import { legacyLines } from '../catalog'
import { lineParts } from './line-parts'
import { playStep, startLyrics } from './lyrics-play'

/** What is lit at one step: the line, and its text up to and with the step. */
export type LyricsStep = { line: number; sung: string }

export type StepMismatch = {
    /** Counts from 0, the state before the first note. */
    step: number
    /** Null where one of them has already ended. */
    legacy: LyricsStep | null
    now: LyricsStep | null
}

/** The old tool drew runs of white space as one space and underscores as such. */
const asRead = (text: string) => text.replace(/[\s_]+/g, ' ').trim()

/** Every step of the old tool on its own lyrics. */
export function legacySteps(lyrics: string): LyricsStep[] {
    return legacyLines(lyrics).flatMap((words, line) =>
        words.flatMap((syllables, word) =>
            syllables.map((_, syllable) => ({
                line,
                sung: asRead(
                    [
                        ...words.slice(0, word).map((sung) => sung.join('')),
                        syllables.slice(0, syllable + 1).join(''),
                    ].join(' ')
                ),
            }))
        )
    )
}

/** Every step of the stage screen, taken as notes take them. */
export function lyricsSteps(lyrics: string): LyricsStep[] {
    const steps: LyricsStep[] = []
    let play = startLyrics(lyrics)
    let hasMoved = play.lines.length > 0

    while (hasMoved) {
        const { place, lines } = play

        steps.push({
            line: place.line,
            sung: asRead(lineParts(lines[place.line] ?? [], place).sung),
        })
        ;({ play, hasMoved } = playStep(play, 'next', 0))
    }

    return steps
}

/** The first step at which stored lyrics part from the old tool's. */
export function findStepMismatch(
    legacyLyrics: string,
    lyrics: string
): StepMismatch | null {
    const legacy = legacySteps(legacyLyrics)
    const now = lyricsSteps(lyrics)

    for (let step = 0; step < Math.max(legacy.length, now.length); step += 1) {
        const [before, after] = [legacy[step] ?? null, now[step] ?? null]

        if (before?.line !== after?.line || before?.sung !== after?.sung) {
            return { step, legacy: before, now: after }
        }
    }

    return null
}
