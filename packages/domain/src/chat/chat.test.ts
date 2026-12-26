import { expect, test } from 'vitest'
import { retryDelayAfter, turnDueAt } from './bot-turn'
import { externalKeyOf, INGEST_BOUNDS, parseIngestBatch } from './ingest'
import { suggestPerson } from './sender-match'

test('a turn waits for a pause, but not for ever', () => {
    expect(turnDueAt(0, 0)).toBe(60_000)
    expect(turnDueAt(0, 200_000)).toBe(260_000)
    expect(turnDueAt(0, 290_000)).toBe(300_000)
    expect(turnDueAt(0, 400_000)).toBe(300_000)
})

test('a turn is tried three times', () => {
    expect([1, 2, 3].map(retryDelayAfter)).toEqual([120_000, 900_000, null])
})

const MESSAGE = {
    groupId: 'g',
    groupName: 'Band',
    senderId: 's',
    senderName: 'Ada',
    sentAt: 1,
    text: 'Soundcheck um 18 Uhr',
    quote: { senderId: 's', sentAt: 0, text: 'Wann?' },
    correctsSentAt: null,
    attachments: [{ contentType: 'image/jpeg', name: '', size: null }],
}
const parse = (change: object = {}, body: object = {}) =>
    parseIngestBatch({
        source: 'signal',
        messages: [{ ...MESSAGE, ...change }],
        ...body,
    })

test('takes a message as it is, without what it does not know', () => {
    expect(parse({ secret: 'x' })).toEqual({ ok: true, messages: [MESSAGE] })
})

test.each([
    [{ text: ' ' }, {}],
    [{ text: 'x'.repeat(INGEST_BOUNDS.text + 1) }, {}],
    [{ senderId: '' }, {}],
    [{ groupId: 7 }, {}],
    [{ sentAt: 1.5 }, {}],
    [{ sentAt: '1' }, {}],
    [{ quote: undefined }, {}],
    [{ attachments: [null] }, {}],
    [{ attachments: Array(21).fill(MESSAGE.attachments[0]) }, {}],
    [{}, { source: 'telegram' }],
    [{}, { messages: Array(51).fill(MESSAGE) }],
    [{}, { messages: 'all' }],
])('turns down %j %j', (change, body) => {
    expect(parse(change, body)).toMatchObject({ ok: false })
})

test('a key tells messages apart, whatever their ids contain', () => {
    const keyOf = (change: object) =>
        externalKeyOf('signal', { ...MESSAGE, ...change })

    expect(keyOf({ text: 'other' })).toBe(keyOf({}))
    expect(keyOf({ sentAt: 2 })).not.toBe(keyOf({}))
    expect(keyOf({ groupId: 'a","b', senderId: 'c' })).not.toBe(
        keyOf({ groupId: 'a', senderId: 'b","c' })
    )
})

test('suggests a member only where the names leave no doubt', () => {
    const people = ['Max Meyer', 'Max Schulz', 'Zoë', '', 'Ada Lovelace'].map(
        (name) => ({ name })
    )
    const suggest = (name: string) => suggestPerson(name, people)?.name

    expect(suggest('ada')).toBe('Ada Lovelace')
    expect(suggest('Zoe 🎸')).toBe('Zoë')
    expect(suggest('Max M.')).toBe('Max Meyer')
    expect(suggest('max schulz')).toBe('Max Schulz')
    expect(suggest('Max')).toBeUndefined()
    expect(suggest('Ada Byron')).toBeUndefined()
    expect(suggest('🎸')).toBeUndefined()
})
