import { paginationOptsValidator } from 'convex/server'
import { v } from 'convex/values'
import type { Doc } from '../_generated/dataModel'
import {
    adminMutation,
    memberMutation,
    memberQuery,
    publicQuery,
} from '../lib/functions'
import { getOrganizationBySlug } from '../organization/organizationModel'
import {
    createEvent,
    deleteEvent,
    getEvent,
    listPublicEvents,
    listUpcomingEvents,
    paginatePastEvents,
    setEventCancelled,
    updateEvent,
} from './eventModel'
import { actorOf } from './actor'
import { listScheduleItems } from './eventLedger'
import { lineupReader } from './lineupSlotModel'

function summaryOf({ _id, title, date, location, cancelledAt }: Doc<'event'>) {
    return {
        _id,
        title,
        date,
        location,
        isCancelled: cancelledAt !== undefined,
    }
}

/** `today` is the caller's calendar day. The next event comes first. */
export const listUpcoming = memberQuery({
    args: { today: v.string() },
    handler: async (ctx, { today }) => {
        const organizationId = ctx.organization._id
        const events = await listUpcomingEvents(ctx, organizationId, today)
        const readLineup = await lineupReader(ctx, organizationId)

        return Promise.all(
            events.map(async (event) => ({
                ...summaryOf(event),
                lineup: await readLineup(event._id),
            }))
        )
    },
})

/** The latest event comes first. */
export const listPast = memberQuery({
    args: { today: v.string(), paginationOpts: paginationOptsValidator },
    handler: async (ctx, { today, paginationOpts }) => {
        const result = await paginatePastEvents(
            ctx,
            ctx.organization._id,
            today,
            paginationOpts
        )

        return { ...result, page: result.page.map(summaryOf) }
    },
})

/** Takes the id as an address carries it. Null when it names no event here. */
export const get = memberQuery({
    args: { eventId: v.string() },
    handler: async (ctx, args) => {
        const organizationId = ctx.organization._id
        const eventId = ctx.db.normalizeId('event', args.eventId)
        const event = eventId && (await getEvent(ctx, organizationId, eventId))

        if (!event) {
            return null
        }

        const readLineup = await lineupReader(ctx, organizationId)
        const schedule = await listScheduleItems(ctx, event._id)

        return {
            ...summaryOf(event),
            locationUrl: event.locationUrl,
            link: event.link,
            contactPerson: event.contactPerson,
            fee: event.fee,
            description: event.description,
            isPublic: event.isPublic,
            publicNote: event.publicNote,
            schedule: schedule.map(({ _id, time, label }) => ({
                _id,
                time,
                label,
            })),
            lineup: await readLineup(event._id),
        }
    },
})

/**
 * What the website shows: events marked public and not cancelled, oldest
 * first, from 180 days before `today` on. Empty for an unknown organization.
 */
export const listPublic = publicQuery({
    args: { organizationSlug: v.string(), today: v.string() },
    handler: async (ctx, { organizationSlug, today }) => {
        const organization = await getOrganizationBySlug(ctx, organizationSlug)

        if (!organization) {
            return []
        }

        const events = await listPublicEvents(ctx, organization._id, today)

        return events.map(
            ({ title, date, location, locationUrl, publicNote }) => ({
                title,
                date,
                location,
                locationUrl,
                publicNote,
            })
        )
    },
})

export const create = memberMutation({
    args: { title: v.string(), date: v.string(), location: v.string() },
    handler: async (ctx, given) =>
        createEvent(ctx, ctx.organization._id, actorOf(ctx), given),
})

const optionalText = v.optional(v.string())

export const update = memberMutation({
    args: {
        eventId: v.id('event'),
        date: optionalText,
        isPublic: v.optional(v.boolean()),
        title: optionalText,
        location: optionalText,
        locationUrl: optionalText,
        link: optionalText,
        contactPerson: optionalText,
        fee: optionalText,
        description: optionalText,
        publicNote: optionalText,
    },
    handler: async (ctx, { eventId, ...edit }) => {
        await updateEvent(
            ctx,
            ctx.organization._id,
            actorOf(ctx),
            eventId,
            edit
        )
    },
})

export const setCancelled = adminMutation({
    args: { eventId: v.id('event'), isCancelled: v.boolean() },
    handler: async (ctx, { eventId, isCancelled }) => {
        await setEventCancelled(
            ctx,
            ctx.organization._id,
            actorOf(ctx),
            eventId,
            isCancelled
        )
    },
})

export const remove = adminMutation({
    args: { eventId: v.id('event') },
    handler: async (ctx, { eventId }) => {
        await deleteEvent(ctx, ctx.organization._id, actorOf(ctx), eventId)
    },
})
