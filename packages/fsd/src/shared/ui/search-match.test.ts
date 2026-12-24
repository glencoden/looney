import { expect, test } from 'vitest'
import { matchesSearch, splitAtMatches } from './search-match'

const marked = (text: string, search: string) =>
    splitAtMatches(text, search)
        .map(({ text, isMatch }) => (isMatch ? `[${text}]` : text))
        .join('')

test.each([
    ['Mr. Brightside', 'bright', 'Mr. [Bright]side'],
    ['Die Ärzte', 'arz', 'Die [Ärz]te'],
    ['Beyoncé', 'BEYONCE', '[Beyoncé]'],
    ['Abba', 'b', 'A[b][b]a'],
    ['What? (Live)', '? (', 'What[? (]Live)'],
    ['A.B', '.*', 'A.B'],
    ['İstanbul', 'stan', 'İ[stan]bul'],
    ['Queen', ' queen ', '[Queen]'],
])('marks in %s the search %s', (text, search, expected) => {
    expect(marked(text, search)).toBe(expected)
})

test('keeps every text for a blank search and only marked ones otherwise', () => {
    expect(matchesSearch('Queen', ' ')).toBe(true)
    expect(matchesSearch('Queen', 'ee')).toBe(true)
    expect(matchesSearch('Queen', 'abba')).toBe(false)
})
