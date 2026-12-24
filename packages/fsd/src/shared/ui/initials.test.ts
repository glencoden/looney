import { expect, test } from 'vitest'
import { initialsOf } from './initials'

test.each([
    ['Ada Lovelace', 'AL'],
    ['Ada King Lovelace', 'AL'],
    ['Ada', 'AD'],
    ['ada.lovelace@band.test', 'AD'],
    ['Örjan', 'ÖR'],
    ['', ''],
])('of %s are %s', (label, initials) => {
    expect(initialsOf(label)).toBe(initials)
})
