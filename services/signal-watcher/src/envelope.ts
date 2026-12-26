import { INGEST_BOUNDS, type IncomingChatMessage } from '@looney/domain/chat'

// The shapes are signal-cli's `JsonMessageEnvelope` and what it contains, cut
// down to what is read here. Any of it may be missing in another version.

type Mention = {
    number?: string | null
    uuid?: string | null
    start?: number
    length?: number
}

type DataMessage = {
    timestamp?: number
    message?: string | null
    viewOnce?: boolean
    groupInfo?: { groupId?: string; groupName?: string | null; type?: string }
    quote?: {
        id?: number
        authorNumber?: string | null
        authorUuid?: string | null
        text?: string | null
    }
    mentions?: Mention[]
    attachments?: {
        contentType?: string
        filename?: string | null
        size?: number | null
    }[]
}

export type Envelope = {
    sourceNumber?: string | null
    sourceUuid?: string | null
    sourceName?: string | null
    dataMessage?: DataMessage
    editMessage?: { targetSentTimestamp?: number; dataMessage?: DataMessage }
}

/** The envelope of a frame of the receive socket. Null for any other frame. */
export function envelopeOf(frame: string): Envelope | null {
    let parsed: unknown

    try {
        parsed = JSON.parse(frame)
    } catch {
        return null
    }

    return typeof parsed === 'object' &&
        parsed !== null &&
        'envelope' in parsed &&
        typeof parsed.envelope === 'object'
        ? parsed.envelope
        : null
}

/** Signal keeps a mention apart, and a placeholder letter in the text. */
function withMentions(
    text: string,
    mentions: Mention[],
    nameOf: (senderId: string) => string | undefined
): string {
    return [...mentions]
        .sort((a, b) => (b.start ?? 0) - (a.start ?? 0))
        .reduce((said, { uuid, number, start = 0, length = 1 }) => {
            const name =
                (uuid && nameOf(uuid)) ||
                (number && nameOf(number)) ||
                number ||
                'someone'

            return `${said.slice(0, start)}@${name}${said.slice(start + length)}`
        }, text)
}

/**
 * What an envelope says, if it is a text someone else wrote in a group. Null
 * for all the rest: receipts, typing, reactions, calls, private messages, and
 * what the bot's own account sent.
 */
export function chatMessageOf(
    {
        sourceNumber,
        sourceUuid,
        sourceName,
        dataMessage,
        editMessage,
    }: Envelope,
    ownNumber: string,
    nameOf: (senderId: string) => string | undefined
): IncomingChatMessage | null {
    const data = dataMessage ?? editMessage?.dataMessage
    const senderId = sourceUuid || sourceNumber
    const groupId = data?.groupInfo?.groupId

    if (
        !data?.message?.trim() ||
        !data.timestamp ||
        !groupId ||
        !senderId ||
        sourceNumber === ownNumber ||
        data.viewOnce
    ) {
        return null
    }

    const { quote, mentions = [], attachments = [] } = data

    return {
        groupId,
        groupName: (data.groupInfo?.groupName ?? '').slice(
            0,
            INGEST_BOUNDS.name
        ),
        senderId,
        senderName: (sourceName ?? '').slice(0, INGEST_BOUNDS.name),
        sentAt: data.timestamp,
        text: withMentions(data.message, mentions, nameOf).slice(
            0,
            INGEST_BOUNDS.text
        ),
        quote: quote?.id
            ? {
                  senderId: quote.authorUuid || quote.authorNumber || '',
                  sentAt: quote.id,
                  text: (quote.text ?? '').slice(0, INGEST_BOUNDS.quote),
              }
            : null,
        correctsSentAt: editMessage?.targetSentTimestamp ?? null,
        attachments: attachments
            .slice(0, INGEST_BOUNDS.attachments)
            .map(({ contentType, filename, size }) => ({
                contentType: (contentType ?? '').slice(0, INGEST_BOUNDS.name),
                name: (filename ?? '').slice(0, INGEST_BOUNDS.name),
                size: size ?? null,
            })),
    }
}
