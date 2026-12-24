import {
    syntheticLog,
    type SyntheticLogName,
    type ToolLogEntry,
} from '@looney/domain/stage'
import { expect, test } from 'vitest'
import { songTimeline, timelineRows } from './song-timeline'

const timelineOf = (name: SyntheticLogName) =>
    songTimeline(syntheticLog(name), { fromSeq: 2, untilSeq: null })

test('makes a note of six datagrams', () => {
    const { notes } = timelineOf('clean')

    expect(notes[0]).toMatchObject({
        from: 2000,
        isTorn: false,
        isMismatch: false,
    })
    expect(notes[0]!.until).toBeCloseTo(2300.4)
    expect(notes.every(({ datagrams }) => datagrams.length === 6)).toBe(true)
})

test('shows from where on the count was wrong', () => {
    const torn = timelineOf('lost-datagram').notes.map(({ isTorn }) => isTorn)

    expect(torn.indexOf(true)).toBe(4)
    expect(torn.slice(4, -1).every(Boolean)).toBe(true)
})

test('names the syllable each step lit', () => {
    const song = syntheticLog('clean')[2]!
    const step = (seq: number, event: object) =>
        ({ seq, at: 0, ms: seq * 10, kind: 'step', ...event }) as ToolLogEntry
    const { steps } = songTimeline(
        [
            song,
            step(3, {
                cause: 'note',
                direction: 'next',
                place: { line: 0, word: 1, syllable: 0 },
            }),
            step(4, { cause: 'note', direction: 'next', place: null }),
            step(5, {
                cause: 'key',
                direction: 'previous',
                place: { line: 0, word: 0, syllable: 0 },
            }),
            step(9, { cause: 'reset', direction: null, place: null }),
        ],
        { fromSeq: 2, untilSeq: 9 }
    )

    expect(steps).toEqual([
        { seq: 3, at: 30, cause: 'note', isBack: false, syllable: 'lit' },
        { seq: 4, at: 40, cause: 'note', isBack: false, syllable: null },
        { seq: 5, at: 50, cause: 'key', isBack: true, syllable: 'Six' },
    ])
})

test('leaves out rows in which nothing happened', () => {
    const rows = timelineRows(timelineOf('clean'), 1000)

    expect(rows[0]!.from).toBe(2000)
    expect(rows.flatMap(({ notes }) => notes)).toHaveLength(
        timelineOf('clean').notes.length
    )
})

test('an empty log is an empty timeline', () => {
    const timeline = songTimeline([], { fromSeq: 0, untilSeq: null })

    expect(timeline).toEqual({
        notes: [],
        steps: [],
        duration: 0,
    })
    expect(timelineRows(timeline, 1000)).toEqual([])
})
