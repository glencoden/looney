import { expect, test } from 'vitest'
import { firstName } from './first-name'

test.each([
    [' Ada  Lovelace ', 'x@band.test', 'Ada'],
    ['', 'grace.hopper@band.test', 'Grace'],
    ['', '42@band.test', ''],
])('of "%s" with %s is "%s"', (name, email, expected) => {
    expect(firstName({ name, email })).toBe(expected)
})
