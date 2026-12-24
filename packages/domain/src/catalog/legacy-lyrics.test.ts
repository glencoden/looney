import { expect, test } from 'vitest'
import { legacyLines, lyricsFromLegacy } from './legacy-lyrics'
import { parseLyrics } from './lyrics'

/** Writes a break as `|` and a pause as `%`, which reads better. */
const b = (text: string) =>
    text.replaceAll('|', '\u2027').replaceAll('%', '\u25cb')

test.each([
    ['syllables', 'gam-ble, e-le-ven', 'gam|ble, e|le|ven'],
    ['a doubled hyphen', 'III--EEEE---I', 'III%EEEE%%I'],
    ['a dash between words', 'INTRO - RIFF', 'INTRO %% RIFF'],
    ['hyphens at the edge', 'Ag-ain and -again you-', 'Ag|ain and %again you%'],
    ['spaces at the end', 'sing it  \nnow ', 'sing it % %\nnow %'],
    ['doubled spaces', '  sing  it', '% % sing % it'],
    ['blank lines', 'one\r\n\r\n \r\ntwo\nthree', 'one\n\ntwo\nthree'],
    ['indented after a blank line', 'one\n\n two', 'one\n\n% two'],
    ['breaks at both ends', '\none\n\n', '%\none\n\n%'],
    ['a tab', 'one\ttwo \t', 'one_two %'],
    ['nothing', '', ''],
])('converts %s with its steps', (_, legacy, stored) => {
    const converted = lyricsFromLegacy(legacy)
    const counts = (lines: string[][][]) =>
        lines.map((words) => words.map((syllables) => syllables.length))

    expect(converted).toBe(b(stored))
    expect(counts(parseLyrics(converted))).toEqual(counts(legacyLines(legacy)))
})
