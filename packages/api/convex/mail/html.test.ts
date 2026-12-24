import { expect, test } from 'vitest'
import { mailHtml } from './html'

test('keeps paragraphs, links an address and escapes the rest', () => {
    expect(
        mailHtml('<b>Ada</b> & "Bob"\nhello\n\nhttps://band.test/a?b=1&c=2')
    ).toBe(
        '<p>&lt;b&gt;Ada&lt;/b&gt; &amp; &quot;Bob&quot;<br>hello</p>\n' +
            '<p><a href="https://band.test/a?b=1&amp;c=2">https://band.test/a?b=1&amp;c=2</a></p>'
    )
})

test('links nothing inside a sentence', () => {
    expect(mailHtml('See https://band.test now')).toBe(
        '<p>See https://band.test now</p>'
    )
})
