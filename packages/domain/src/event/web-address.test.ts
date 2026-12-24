import { expect, test } from 'vitest'
import { parseWebAddress } from './web-address'

test.each([
    [
        'https://alte-halle.de/anfahrt?x=1#y',
        'https://alte-halle.de/anfahrt?x=1#y',
    ],
    [' maps.app.goo.gl/abc ', 'https://maps.app.goo.gl/abc'],
    ['http://halle.de', 'http://halle.de'],
    ['halle.de:8080/a', 'https://halle.de:8080/a'],
    ['', ''],
])('takes %j', (typed, address) => {
    expect(parseWebAddress(typed)).toBe(address)
})

test.each([
    'javascript:alert(1)//a.de',
    'data:text/html,a.de',
    'mailto:ada@band.de',
    'Alte Halle',
    'halle',
    'https://',
    'https://halle.de/a b',
])('declines %j', (typed) => {
    expect(parseWebAddress(typed)).toBeNull()
})
