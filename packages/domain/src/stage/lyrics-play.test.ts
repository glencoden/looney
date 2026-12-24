import { expect, test } from 'vitest'
import { lineProgress, syllableAt, type LyricsPlace } from './lyrics-place'
import {
    playStep,
    resetLyrics,
    songOverAt,
    startLyrics,
    type LyricsPlay,
} from './lyrics-play'

const LYRICS = 'Hel‧lo you\n\nWell-known'

const lit = ({ lines, place }: LyricsPlay) => syllableAt(lines, place)

function walk(play: LyricsPlay, direction: 'next' | 'previous') {
    const seen = [lit(play)]

    for (;;) {
        const step = playStep(play, direction, 0)

        if (!step.hasMoved) {
            return { seen, play: step.play }
        }

        play = step.play
        seen.push(lit(play))
    }
}

test('steps through every syllable and back, and stops at both ends', () => {
    const syllables = ['Hel', 'lo', 'you', 'Well-known']
    const forth = walk(startLyrics(LYRICS), 'next')

    expect(forth.seen).toEqual(syllables)
    expect(walk(forth.play, 'previous').seen).toEqual([...syllables].reverse())
})

test('steps through pauses, also at the end, and goes on standing there', () => {
    const seen = ['', 'Hel', '', 'lo', '', 'you', '']
    const forth = walk(startLyrics('○Hel○lo ○\nyou ○'), 'next')

    expect(forth.seen).toEqual(seen)

    const after = playStep(forth.play, 'next', 5000)

    expect(after.hasMoved).toBe(false)
    expect(after.play).toMatchObject({
        place: { line: 1, word: 1, syllable: 0 },
        lastStepAt: 5000,
    })
    expect(walk(after.play, 'previous').seen).toEqual([...seen].reverse())
})

test('stands still on empty lyrics', () => {
    const play = startLyrics('')

    expect(lit(play)).toBeNull()
    expect(walk(play, 'next').seen).toEqual([null])
    expect(lineProgress(play.lines, play.place)).toBe(0)
})

test('a line goes from 0 on its first syllable to 1 on its last', () => {
    const { lines } = startLyrics(LYRICS)
    const at = (line: number, word: number, syllable: number): LyricsPlace => ({
        line,
        word,
        syllable,
    })

    expect(lineProgress(lines, at(0, 0, 0))).toBe(0)
    expect(lineProgress(lines, at(0, 0, 1))).toBe(0.5)
    expect(lineProgress(lines, at(0, 1, 0))).toBe(1)
    expect(lineProgress(lines, at(1, 0, 0))).toBe(0)
})

test('is over ten idle seconds after three minutes', () => {
    const step = (play: LyricsPlay, seconds: number) =>
        playStep(play, 'next', seconds * 1000).play
    const start = startLyrics(LYRICS)
    const first = step(start, 100)

    expect(songOverAt(start)).toBeNull()
    expect(songOverAt(first)).toBe(290_000)
    expect(songOverAt(step(first, 200))).toBe(290_000)
    expect(songOverAt(step(first, 285))).toBe(295_000)
    expect(songOverAt(resetLyrics(first))).toBeNull()
})
