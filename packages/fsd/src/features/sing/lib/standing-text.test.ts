import { expect, test } from 'vitest'
import { dictionaryFor } from './dictionary'
import type { Standing } from './standing'
import { standingText } from './standing-text'

const en = dictionaryFor(['en'])

test.each<[Standing, string]>([
    [{ kind: 'sending' }, 'Sending…'],
    [{ kind: 'waiting', ahead: 6 }, '6 ahead of you'],
    [{ kind: 'waiting', ahead: 0 }, 'You’re next'],
    [{ kind: 'waiting', ahead: null }, ''],
    [{ kind: 'up-next', ahead: 2 }, 'Up soon · 2 ahead of you'],
    [{ kind: 'up-next', ahead: 0 }, 'You’re next'],
    [{ kind: 'up-next', ahead: null }, 'Up soon'],
    [{ kind: 'live' }, 'Live now'],
    [{ kind: 'no-show' }, 'Missed'],
])('%j reads “%s”', (standing, text) => {
    expect(standingText(standing, en)).toBe(text)
})
