export const CHAT_SOURCES = ['signal'] as const

export type ChatSource = (typeof CHAT_SOURCES)[number]

/** A message as whoever watches the chat hands it over. */
export type IncomingChatMessage = {
    groupId: string
    groupName: string
    senderId: string
    /** As the sender calls themselves. */
    senderName: string
    sentAt: number
    text: string
    /** The message this one answers. `text` may be shortened. */
    quote: { senderId: string; sentAt: number; text: string } | null
    /** When the message this one corrects was sent. */
    correctsSentAt: number | null
    attachments: { contentType: string; name: string; size: number | null }[]
}

export const INGEST_BOUNDS = {
    messages: 50,
    /** Of the body, in bytes. */
    body: 512 * 1024,
    id: 200,
    name: 200,
    text: 8000,
    quote: 500,
    attachments: 20,
}

export type IngestBatch =
    { ok: true; messages: IncomingChatMessage[] } | { ok: false; error: string }

type Fields = Record<string, unknown>

const isFields = (value: unknown): value is Fields =>
    typeof value === 'object' && value !== null && !Array.isArray(value)

class Malformed extends Error {}

function text(fields: Fields, key: string, max: number, isRequired = false) {
    const value = fields[key]

    if (typeof value !== 'string' || value.length > max) {
        throw new Malformed(`${key} is no text of at most ${max} letters`)
    }

    if (isRequired && value.trim() === '') {
        throw new Malformed(`${key} is empty`)
    }

    return value
}

function count(fields: Fields, key: string): number {
    const value = fields[key]

    if (!Number.isSafeInteger(value) || (value as number) < 0) {
        throw new Malformed(`${key} is no whole number`)
    }

    return value as number
}

function parseQuote(value: unknown): IncomingChatMessage['quote'] {
    if (value === null) {
        return null
    }

    if (!isFields(value)) {
        throw new Malformed('quote is no object')
    }

    return {
        senderId: text(value, 'senderId', INGEST_BOUNDS.id),
        sentAt: count(value, 'sentAt'),
        text: text(value, 'text', INGEST_BOUNDS.quote),
    }
}

function parseAttachments(value: unknown): IncomingChatMessage['attachments'] {
    if (!Array.isArray(value) || value.length > INGEST_BOUNDS.attachments) {
        throw new Malformed('attachments is no list, or too long')
    }

    return value.map((attachment) => {
        if (!isFields(attachment)) {
            throw new Malformed('an attachment is no object')
        }

        return {
            contentType: text(attachment, 'contentType', INGEST_BOUNDS.name),
            name: text(attachment, 'name', INGEST_BOUNDS.name),
            size: attachment.size === null ? null : count(attachment, 'size'),
        }
    })
}

function parseMessage(value: unknown): IncomingChatMessage {
    if (!isFields(value)) {
        throw new Malformed('a message is no object')
    }

    return {
        groupId: text(value, 'groupId', INGEST_BOUNDS.id, true),
        groupName: text(value, 'groupName', INGEST_BOUNDS.name),
        senderId: text(value, 'senderId', INGEST_BOUNDS.id, true),
        senderName: text(value, 'senderName', INGEST_BOUNDS.name),
        sentAt: count(value, 'sentAt'),
        text: text(value, 'text', INGEST_BOUNDS.text, true),
        quote: parseQuote(value.quote),
        correctsSentAt:
            value.correctsSentAt === null
                ? null
                : count(value, 'correctsSentAt'),
        attachments: parseAttachments(value.attachments),
    }
}

/** Reads the body of an ingest request. One bad message spoils the batch. */
export function parseIngestBatch(body: unknown): IngestBatch {
    try {
        if (!isFields(body) || !Array.isArray(body.messages)) {
            throw new Malformed('messages is no list')
        }

        if (body.source !== 'signal') {
            throw new Malformed('source is unknown')
        }

        if (body.messages.length > INGEST_BOUNDS.messages) {
            throw new Malformed(
                `more than ${INGEST_BOUNDS.messages} messages at once`
            )
        }

        return { ok: true, messages: body.messages.map(parseMessage) }
    } catch (error) {
        if (error instanceof Malformed) {
            return { ok: false, error: error.message }
        }

        throw error
    }
}

/**
 * Names a message among all of its organization, so that one delivered twice
 * is stored once. Nobody sends two messages in the same millisecond.
 */
export function externalKeyOf(
    source: ChatSource,
    {
        groupId,
        senderId,
        sentAt,
    }: Pick<IncomingChatMessage, 'groupId' | 'senderId' | 'sentAt'>
): string {
    return JSON.stringify([source, groupId, senderId, sentAt])
}
