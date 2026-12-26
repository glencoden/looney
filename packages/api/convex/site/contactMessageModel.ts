import { isCalendarDay } from '@looney/domain/calendar-day'
import {
    EMAIL_ADDRESS,
    isEmailAddress,
    normalizeEmail,
    testRunOf,
} from '@looney/domain/identity'
import {
    CONTACT_EVENT_PLACE,
    CONTACT_MESSAGE,
    CONTACT_NAME,
} from '@looney/domain/site'
import type { PaginationOptions } from 'convex/server'
import type { Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import type { MutationCtx } from '../lib/context'
import { boundTextOrRefuse, refuse } from '../lib/refuse'

export type ContactMessageGiven = {
    name: string
    email: string
    message: string
    eventDate: string
    eventPlace: string
}

/** Refuses what the form must not send. Empty optional fields are left out. */
export function boundContactMessage(given: ContactMessageGiven) {
    const email = normalizeEmail(boundTextOrRefuse(given.email, EMAIL_ADDRESS))
    const eventDate = given.eventDate.trim()
    const eventPlace = boundTextOrRefuse(given.eventPlace, CONTACT_EVENT_PLACE)

    if (!isEmailAddress(email)) {
        refuse('EMAIL_INVALID')
    }

    if (eventDate !== '' && !isCalendarDay(eventDate)) {
        refuse('DATE_INVALID')
    }

    return {
        name: boundTextOrRefuse(given.name, CONTACT_NAME),
        email,
        message: boundTextOrRefuse(given.message, CONTACT_MESSAGE),
        ...(eventDate !== '' && { eventDate }),
        ...(eventPlace !== '' && { eventPlace }),
    }
}

export async function storeContactMessage(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    content: ReturnType<typeof boundContactMessage>
) {
    return ctx.db.insert('contact_message', {
        organizationId,
        ...content,
        delivery: { status: 'pending' },
    })
}

export async function requireContactMessage(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    contactMessageId: Id<'contact_message'>
) {
    const message = await ctx.db.get(contactMessageId)

    return message?.organizationId === organizationId
        ? message
        : refuse('NOT_FOUND')
}

/** The latest message comes first. */
export async function paginateContactMessages(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    paginationOpts: PaginationOptions
) {
    return ctx.db
        .query('contact_message')
        .withIndex('by_organizationId', (q) =>
            q.eq('organizationId', organizationId)
        )
        .order('desc')
        .paginate(paginationOpts)
}

export async function deleteContactMessagesOfTestRun(
    ctx: MutationCtx,
    organizationId: Id<'organization'>,
    run: string
) {
    const messages = await ctx.db
        .query('contact_message')
        .withIndex('by_organizationId', (q) =>
            q.eq('organizationId', organizationId)
        )
        .collect()

    for (const { _id, email } of messages) {
        if (testRunOf(email) === run) {
            await ctx.db.delete(_id)
        }
    }
}
