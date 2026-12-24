import { HOUR } from '@convex-dev/rate-limiter'
import { CONTACT_MIN_FILL_MS, contactMail } from '@looney/domain/site'
import { paginationOptsValidator } from 'convex/server'
import { v } from 'convex/values'
import { internal } from '../_generated/api'
import {
    internalAction,
    internalMutation,
    internalQuery,
} from '../_generated/server'
import { requireEnv } from '../lib/env'
import { adminMutation, adminQuery, publicMutation } from '../lib/functions'
import { limitGlobally, limitPerKey, type RateLimit } from '../lib/rateLimit'
import { refuse } from '../lib/refuse'
import { hashSecret } from '../lib/secret'
import { sendMail } from '../mail/send'
import { getOrganizationBySlug } from '../organization/organizationModel'
import {
    boundContactMessage,
    paginateContactMessages,
    requireContactMessage,
    storeContactMessage,
} from './contactMessageModel'

const MESSAGES_PER_ADDRESS: RateLimit = {
    name: 'contactMessagePerAddress',
    config: { kind: 'token bucket', rate: 3, period: HOUR },
}

const MESSAGES_IN_TOTAL: RateLimit = {
    name: 'contactMessageInTotal',
    config: { kind: 'token bucket', rate: 30, period: HOUR, capacity: 20 },
}

const ERROR_MAX_LENGTH = 500

/**
 * `website` is a field no person sees: whoever fills it in is answered as if
 * the message had been sent. `filledInMs` is how long the form was open.
 */
export const send = publicMutation({
    args: {
        organizationSlug: v.string(),
        name: v.string(),
        email: v.string(),
        message: v.string(),
        eventDate: v.string(),
        eventPlace: v.string(),
        website: v.string(),
        filledInMs: v.number(),
    },
    handler: async (
        ctx,
        { organizationSlug, website, filledInMs, ...given }
    ) => {
        if (website !== '') {
            return null
        }

        const content = boundContactMessage(given)
        const organization = await getOrganizationBySlug(ctx, organizationSlug)

        if (!organization) {
            refuse('NOT_FOUND')
        }

        if (filledInMs < CONTACT_MIN_FILL_MS) {
            refuse('SENT_TOO_FAST')
        }

        // The limiter keeps its keys, so it gets no address to keep.
        await limitPerKey(
            ctx,
            MESSAGES_PER_ADDRESS,
            await hashSecret(content.email)
        )
        await limitGlobally(ctx, MESSAGES_IN_TOTAL)

        const contactMessageId = await storeContactMessage(
            ctx,
            organization._id,
            content
        )

        await ctx.scheduler.runAfter(0, internal.site.contactMessage.deliver, {
            contactMessageId,
        })

        return null
    },
})

export const list = adminQuery({
    args: { paginationOpts: paginationOptsValidator },
    handler: async (ctx, { paginationOpts }) => {
        const result = await paginateContactMessages(
            ctx,
            ctx.organization._id,
            paginationOpts
        )

        return {
            ...result,
            page: result.page.map(
                ({ _id, _creationTime, organizationId: _, ...message }) => ({
                    _id,
                    createdAt: _creationTime,
                    eventDate: null,
                    eventPlace: null,
                    ...message,
                })
            ),
        }
    },
})

/** Sends the mail of a message again, whatever became of the first one. */
export const redeliver = adminMutation({
    args: { contactMessageId: v.id('contact_message') },
    handler: async (ctx, { contactMessageId }) => {
        await requireContactMessage(ctx, ctx.organization._id, contactMessageId)
        await ctx.db.patch(contactMessageId, {
            delivery: { status: 'pending' },
        })
        await ctx.scheduler.runAfter(0, internal.site.contactMessage.deliver, {
            contactMessageId,
        })
    },
})

export const remove = adminMutation({
    args: { contactMessageId: v.id('contact_message') },
    handler: async (ctx, { contactMessageId }) => {
        await requireContactMessage(ctx, ctx.organization._id, contactMessageId)
        await ctx.db.delete(contactMessageId)
    },
})

export const readForDelivery = internalQuery({
    args: { contactMessageId: v.id('contact_message') },
    handler: async (ctx, { contactMessageId }) => ctx.db.get(contactMessageId),
})

export const recordDelivery = internalMutation({
    args: {
        contactMessageId: v.id('contact_message'),
        error: v.union(v.string(), v.null()),
    },
    handler: async (ctx, { contactMessageId, error }) => {
        if (!(await ctx.db.get(contactMessageId))) {
            return
        }

        await ctx.db.patch(contactMessageId, {
            delivery:
                error === null
                    ? { status: 'sent', at: Date.now() }
                    : {
                          status: 'failed',
                          at: Date.now(),
                          error: error.slice(0, ERROR_MAX_LENGTH),
                      },
        })
    },
})

/** A message the provider turns down stays, marked failed with the reason. */
export const deliver = internalAction({
    args: { contactMessageId: v.id('contact_message') },
    handler: async (ctx, { contactMessageId }) => {
        const message = await ctx.runQuery(
            internal.site.contactMessage.readForDelivery,
            { contactMessageId }
        )

        if (!message) {
            return
        }

        let error: string | null = null

        try {
            await sendMail(ctx, {
                to: requireEnv('CONTACT_INBOX'),
                replyTo: message.email,
                ...contactMail(message),
            })
        } catch (thrown) {
            error = thrown instanceof Error ? thrown.message : String(thrown)
        }

        await ctx.runMutation(internal.site.contactMessage.recordDelivery, {
            contactMessageId,
            error,
        })
    },
})
