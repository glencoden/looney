import { expect, test } from 'vitest'
import { lyricsFromLegacy } from '../catalog'
import { findStepMismatch, legacySteps, lyricsSteps } from './legacy-steps'

test('steps as the old tool did, silent ones included', () => {
    expect(legacySteps('Hel-lo  you- \r\n\r\nex-girl\n')).toEqual([
        { line: 0, sung: 'Hel' },
        { line: 0, sung: 'Hello' },
        { line: 0, sung: 'Hello' },
        { line: 0, sung: 'Hello you' },
        { line: 0, sung: 'Hello you' },
        { line: 0, sung: 'Hello you' },
        { line: 1, sung: 'ex' },
        { line: 1, sung: 'exgirl' },
        { line: 2, sung: '' },
    ])
    expect(legacySteps('')).toEqual([])
})

test.each([
    'Hel-lo  you- \r\n\r\nex-girl\n',
    '\n* - *\n  I_am -here--now',
    '-\n--\n \n',
    ' ',
    '',
])('converted lyrics take the same steps: %j', (legacy) => {
    expect(lyricsSteps(lyricsFromLegacy(legacy))).toEqual(legacySteps(legacy))
    expect(findStepMismatch(legacy, lyricsFromLegacy(legacy))).toBeNull()
})

test('names the first step that differs', () => {
    expect(findStepMismatch('sing  it', 'sing it')).toEqual({
        step: 1,
        legacy: { line: 0, sung: 'sing' },
        now: { line: 0, sung: 'sing it' },
    })
    expect(findStepMismatch('sing ', 'sing')).toEqual({
        step: 1,
        legacy: { line: 0, sung: 'sing' },
        now: null,
    })
})
