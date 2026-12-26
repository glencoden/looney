import { BOT_MODES, CHAT_SOURCES } from '@looney/domain/chat'
import { defineTable } from 'convex/server'
import { v } from 'convex/values'
import { eventChange } from '../event/tables'

export const chatSource = v.union(
    ...CHAT_SOURCES.map((source) => v.literal(source))
)

export const botMode = v.union(...BOT_MODES.map((mode) => v.literal(mode)))

const quote = v.object({
    senderId: v.string(),
    sentAt: v.number(),
    text: v.string(),
})

const attachment = v.object({
    contentType: v.string(),
    name: v.string(),
    size: v.union(v.number(), v.null()),
})

/** `IncomingChatMessage` of the domain. */
export const incomingChatMessage = v.object({
    groupId: v.string(),
    groupName: v.string(),
    senderId: v.string(),
    senderName: v.string(),
    sentAt: v.number(),
    text: v.string(),
    quote: v.union(quote, v.null()),
    correctsSentAt: v.union(v.number(), v.null()),
    attachments: v.array(attachment),
})

export const botTurnEnd = v.union(
    v.object({ status: v.literal('done'), words: v.string() }),
    v.object({ status: v.literal('failed'), error: v.string() })
)

export const botCallOutcome = v.union(
    /** Without changes where the event already said so. */
    v.object({
        kind: v.literal('applied'),
        changeIds: v.array(v.id('event_change')),
    }),
    v.object({
        kind: v.literal('dry-run'),
        changes: v.array(
            v.object({
                /** Null for an event the call would have created. */
                eventId: v.union(v.id('event'), v.null()),
                eventTitle: v.string(),
                change: eventChange,
            })
        ),
    }),
    v.object({ kind: v.literal('refused'), error: v.string() })
)

export const chatTables = {
    // None means the bot is off.
    chat_bot_setting: defineTable({
        organizationId: v.id('organization'),
        mode: botMode,
    }).index('by_organizationId', ['organizationId']),

    chat_ingest_secret: defineTable({
        organizationId: v.id('organization'),
        /** Tells an admin which watcher holds it. */
        name: v.string(),
        secretHash: v.string(),
        lastUsedAt: v.optional(v.number()),
        revokedAt: v.optional(v.number()),
    })
        .index('by_secretHash', ['secretHash'])
        .index('by_organizationId_and_revokedAt', [
            'organizationId',
            'revokedAt',
        ]),

    /**
     * A group a watcher has heard from. Until an admin links it, this row is
     * all that is kept of it.
     */
    chat_group: defineTable({
        organizationId: v.id('organization'),
        source: chatSource,
        /** The id the source gives it. */
        externalId: v.string(),
        name: v.string(),
        linkedAt: v.optional(v.number()),
        lastMessageAt: v.number(),
        /** `_creationTime` of the last message the bot has dealt with. */
        readUpTo: v.optional(v.number()),
        /** Since when a message waits for the bot, and what will wake it. */
        waiting: v.optional(
            v.object({
                since: v.number(),
                wakeId: v.id('_scheduled_functions'),
            })
        ),
        /** The turn that is running. There is one at a time. */
        botTurnId: v.optional(v.id('chat_bot_turn')),
    })
        .index('by_organizationId_and_source_and_externalId', [
            'organizationId',
            'source',
            'externalId',
        ])
        .index('by_organizationId_and_linkedAt', [
            'organizationId',
            'linkedAt',
        ]),

    // Append-only.
    chat_message: defineTable({
        organizationId: v.id('organization'),
        chatGroupId: v.id('chat_group'),
        source: chatSource,
        /** `externalKeyOf` of the domain. */
        externalKey: v.string(),
        senderId: v.string(),
        /** As the sender called themselves then. */
        senderName: v.string(),
        sentAt: v.number(),
        receivedAt: v.number(),
        text: v.string(),
        quote: v.optional(quote),
        correctsSentAt: v.optional(v.number()),
        /** What was attached, never the files. */
        attachments: v.array(attachment),
    })
        .index('by_organizationId_and_externalKey', [
            'organizationId',
            'externalKey',
        ])
        .index('by_chatGroupId', ['chatGroupId']),

    /** Someone who has written in a linked group, and which member that is. */
    chat_sender: defineTable({
        organizationId: v.id('organization'),
        source: chatSource,
        /** The id the source gives them. */
        externalId: v.string(),
        name: v.string(),
        userId: v.optional(v.id('user')),
    })
        .index('by_organizationId_and_source_and_externalId', [
            'organizationId',
            'source',
            'externalId',
        ])
        .index('by_userId', ['userId']),

    // Never changed but for its end, which is written once. What happens in
    // between is appended to `chat_bot_call`, `event_change` and `generation`,
    // so that a turn whose action dies has lost nothing.
    chat_bot_turn: defineTable({
        organizationId: v.id('organization'),
        chatGroupId: v.id('chat_group'),
        isDryRun: v.boolean(),
        /** Counts the tries of the same messages, from 1. */
        attempt: v.number(),
        /** The new messages, in the order they arrived. */
        chatMessageIds: v.array(v.id('chat_message')),
        /** What the bot was shown of the conversation before. */
        earlierMessageIds: v.array(v.id('chat_message')),
        end: v.optional(v.object({ at: v.number(), result: botTurnEnd })),
    })
        .index('by_organizationId', ['organizationId'])
        .index('by_chatGroupId', ['chatGroupId']),

    // Append-only, one row per tool call.
    chat_bot_call: defineTable({
        organizationId: v.id('organization'),
        botTurnId: v.id('chat_bot_turn'),
        tool: v.string(),
        /** As the model wrote it, in JSON. */
        input: v.string(),
        chatMessageIds: v.array(v.id('chat_message')),
        reason: v.string(),
        outcome: botCallOutcome,
    }).index('by_botTurnId', ['botTurnId']),
}
