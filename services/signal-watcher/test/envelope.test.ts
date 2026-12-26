import { parseIngestBatch } from '@looney/domain/chat'
import { expect, test } from 'vitest'
import { chatMessageOf, envelopeOf } from '../src/envelope'
import frames from './fixtures/frames.json' with { type: 'json' }

const NAMES: Record<string, string> = {
    '6f1c2a34-0b1d-4c58-9d5e-1a2b3c4d5e01': 'Jonas',
}

const read = (frame: unknown) => {
    const envelope = envelopeOf(JSON.stringify(frame))

    return (
        envelope && chatMessageOf(envelope, frames.account, (id) => NAMES[id])
    )
}

const GROUP = {
    groupId: 'Pmpi+EfPWmsxiomLe9Nx2XF9HOE483p6iKiFj65iMwI=',
    groupName: 'Looneys intern',
}

test('reads a text in a group', () => {
    expect(read(frames.messages.text)).toEqual({
        ...GROUP,
        senderId: '6f1c2a34-0b1d-4c58-9d5e-1a2b3c4d5e01',
        senderName: 'Jonas',
        sentAt: 1798300800000,
        text: 'Soundcheck Samstag doch erst 18 Uhr',
        quote: null,
        correctsSentAt: null,
        attachments: [],
    })
})

test('names who is mentioned, and what is answered', () => {
    expect(read(frames.messages['quote-and-mention'])).toMatchObject({
        text: '@Jonas passt, sag ich @+4915550000009 auch',
        quote: {
            senderId: '6f1c2a34-0b1d-4c58-9d5e-1a2b3c4d5e01',
            sentAt: 1798300800000,
            text: 'Soundcheck Samstag doch erst 18 Uhr',
        },
    })
})

test('keeps of an attachment what it is', () => {
    expect(read(frames.messages['attachment-with-caption'])).toMatchObject({
        text: 'Der Bühnenplan',
        attachments: [{ contentType: 'image/jpeg', name: '', size: 182044 }],
    })
})

test('an edit is a message of its own that corrects another', () => {
    expect(read(frames.messages.edit)).toMatchObject({
        text: 'Soundcheck Samstag doch erst 18:30',
        sentAt: 1798300980000,
        correctsSentAt: 1798300800000,
    })
})

test.each(Object.entries(frames.ignored))('leaves out: %s', (_name, frame) => {
    expect(read(frame)).toBeNull()
})

test('survives frames it does not know', () => {
    expect(envelopeOf('no json')).toBeNull()
    expect(envelopeOf('[]')).toBeNull()
    expect(envelopeOf('{"envelope":null}')).toBeNull()
    expect(read({ envelope: {} })).toBeNull()
})

test('cuts what the endpoint would turn down', () => {
    const frame = structuredClone(frames.messages.text)

    frame.envelope.sourceName = 'x'.repeat(500)
    frame.envelope.dataMessage.message = 'x'.repeat(20_000)
    frame.envelope.dataMessage.groupInfo.groupName = 'x'.repeat(500)

    expect(
        parseIngestBatch({
            source: 'signal',
            messages: [
                read(frame),
                ...Object.values(frames.messages).map(read),
            ],
        })
    ).toMatchObject({ ok: true })
})
