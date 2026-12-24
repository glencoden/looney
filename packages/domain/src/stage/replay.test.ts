import { expect, test } from 'vitest'
import { isTornPhase, summarizeLog } from './log-summary'
import { playStep, startLyrics } from './lyrics-play'
import { syllableAt } from './lyrics-place'
import { NOTE_SIGNAL_START, readDatagram } from './note-signal'
import { replayOf } from './replay'
import { syntheticLog, type SyntheticLogName } from './synthetic-log'

/** The syllables a log lights and when, in milliseconds since the first note. */
function perform(name: SyntheticLogName) {
    let signal = NOTE_SIGNAL_START
    let play = startLyrics('')
    const lit: { ms: number; syllable: string | null }[] = []

    for (const { after, input } of replayOf(syntheticLog(name), 1)) {
        if (input.kind === 'song') {
            play = startLyrics(input.song?.lyrics ?? '')
        } else if (input.kind === 'datagram') {
            const read = readDatagram(signal, input.hex)

            signal = read.signal

            if (read.reading.isStep) {
                play = playStep(play, 'next', after).play
                lit.push({
                    ms: Math.round(after - 2000),
                    syllable: syllableAt(play.lines, play.place),
                })
            }
        }
    }

    return lit
}

const tornIn = (name: SyntheticLogName) =>
    syntheticLog(name).filter(
        (entry) => entry.kind === 'datagram' && isTornPhase(entry)
    ).length

const clean = perform('clean')

test('a clean run lights a syllable as each note begins, up to the last', () => {
    expect(clean.slice(0, 4)).toEqual([
        { ms: 0, syllable: 'lit' },
        { ms: 400, syllable: 'tle' },
        { ms: 800, syllable: 'pack' },
        { ms: 1200, syllable: 'ets' },
    ])
    expect(clean.at(-1)?.syllable).toBe('gain')
    // The note on a pause takes its time and lights nothing.
    expect(clean.map(({ syllable }) => syllable).join(' ')).toContain(
        'the way,  the rest'
    )
    expect(summarizeLog(syntheticLog('clean'))).toMatchObject({
        notes: clean.length,
        datagrams: clean.length * 6,
        mismatches: 0,
        tornPhases: 0,
    })
})

test('after a lost datagram every syllable comes as its note ends, for the rest of the song', () => {
    const lost = perform('lost-datagram')

    expect(lost.map(({ syllable }) => syllable)).toEqual(
        clean.map(({ syllable }) => syllable)
    )
    expect(lost.slice(0, 4)).toEqual(clean.slice(0, 4))
    expect(lost.slice(4).map(({ ms }) => ms)).toEqual(
        clean.slice(4).map(({ ms }) => ms + 300)
    )
    expect(tornIn('lost-datagram')).toBeGreaterThan(clean.length)
})

test('a doubled datagram tears every later note apart, though the syllables stay on time', () => {
    const doubled = perform('duplicate-datagram')

    expect(doubled).toEqual(clean)
    expect(tornIn('duplicate-datagram')).toBeGreaterThan(clean.length)
})

test('a burst lights its syllables at once and loses none', () => {
    const burst = perform('burst')

    expect(burst.map(({ syllable }) => syllable)).toEqual(
        clean.map(({ syllable }) => syllable)
    )
    expect(burst[9]!.ms - burst[4]!.ms).toBeLessThan(15)
    expect(burst.slice(10)).toEqual(clean.slice(10))
    expect(tornIn('burst')).toBe(0)
})

test('plays faster, and across runs whose clock starts again', () => {
    const run = syntheticLog('clean')
    const once = replayOf(run, 4)
    const twice = replayOf([...run, ...run], 4)

    expect(once.at(-1)!.after).toBeCloseTo(replayOf(run, 1).at(-1)!.after / 4)
    expect(twice).toHaveLength(once.length * 2)
    expect(twice.at(-1)!.after).toBeCloseTo(once.at(-1)!.after * 2)
})
