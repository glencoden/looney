import type { BandChat, ChatLine } from '@looney/ai'
import {
    calendarDayIn,
    dayAsUtcDate,
    HOME_TIME_ZONE,
} from '@looney/domain/calendar-day'
import { DUTIES, lineupOn } from '@looney/domain/event'
import { userLabel } from '@looney/domain/identity'
import type { Doc, Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import { listScheduleItems } from '../event/eventLedger'
import { listUpcomingEvents } from '../event/eventModel'
import { lineupReader } from '../event/lineupSlotModel'
import { listMembers } from '../organization/membershipModel'
import { getOrganizationName } from '../organization/organizationModel'
import { listSlotDefinitions } from '../organization/slotDefinitionModel'
import { getMessages } from './chatMessageModel'
import { listSenders } from './chatSenderModel'

const EVENTS_SHOWN = 30

/** The rows behind the references the model is given. */
export type BandChatRefs = {
    events: [string, Id<'event'>][]
    items: [string, Id<'event_schedule_item'>][]
    /** By name, which no two in use share. */
    slots: [string, Id<'slot_definition'>][]
    members: [string, Id<'user'>][]
    messages: [string, Id<'chat_message'>][]
}

const weekday = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    timeZone: 'UTC',
})

function withWeekday(day: string): string {
    return `${weekday.format(dayAsUtcDate(day))} ${day}`
}

const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: HOME_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
})

/** Everything the model is told for a turn, and nothing of anyone else. */
export async function readBandChat(
    ctx: QueryCtx,
    {
        organizationId,
        chatMessageIds,
        earlierMessageIds,
    }: Pick<
        Doc<'chat_bot_turn'>,
        'organizationId' | 'chatMessageIds' | 'earlierMessageIds'
    >,
    today: string
): Promise<{ chat: BandChat; refs: BandChatRefs }> {
    const members = (await listMembers(ctx, organizationId)).map(
        ({ user }, index) => ({
            ref: `p${index + 1}`,
            userId: user._id,
            name: userLabel(user),
        })
    )
    const refOfMember = new Map(members.map(({ userId, ref }) => [userId, ref]))
    const memberOfSender = new Map(
        (await listSenders(ctx, organizationId)).map(
            ({ externalId, userId }) => [
                externalId,
                userId && refOfMember.get(userId),
            ]
        )
    )
    const slots = await listSlotDefinitions(ctx, organizationId)
    const readLineup = await lineupReader(ctx, organizationId)
    const upcoming = await listUpcomingEvents(ctx, organizationId, today)
    const refs: BandChatRefs = {
        events: [],
        items: [],
        slots: slots.map(({ name, _id }) => [name, _id]),
        members: members.map(({ ref, userId }) => [ref, userId]),
        messages: [],
    }
    const events: BandChat['events'] = []

    for (const event of upcoming.slice(0, EVENTS_SHOWN)) {
        const ref = `e${events.length + 1}`
        const schedule = await listScheduleItems(ctx, event._id)
        const lineup = lineupOn(
            event.date,
            (await readLineup(event._id)).map((slot) => ({
                ...slot,
                definitionArchivedOn:
                    slot.definitionArchivedAt === null
                        ? null
                        : calendarDayIn(
                              slot.definitionArchivedAt,
                              HOME_TIME_ZONE
                          ),
            }))
        )

        refs.events.push([ref, event._id])
        events.push({
            ref,
            title: event.title,
            date: withWeekday(event.date),
            ...(event.cancelledAt !== undefined && { isCancelled: true }),
            location: event.location,
            locationUrl: event.locationUrl,
            link: event.link,
            contactPerson: event.contactPerson,
            fee: event.fee,
            description: event.description,
            publicNote: event.publicNote,
            schedule: schedule.map(({ _id, time, label }) => {
                const itemRef = `i${refs.items.length + 1}`

                refs.items.push([itemRef, _id])

                return { ref: itemRef, time, label }
            }),
            lineup: lineup.map((slot) => ({
                slot: slot.name,
                member:
                    (slot.person && refOfMember.get(slot.person._id)) ?? null,
                note: slot.note,
                duties: DUTIES.filter((duty) => slot[duty]),
            })),
        })
    }

    const earlier = await getMessages(ctx, earlierMessageIds)
    const fresh = await getMessages(ctx, chatMessageIds)
    const all = [...earlier, ...fresh].map((message, index) => ({
        message,
        ref: `m${index + 1}`,
    }))

    refs.messages = all.map(({ ref, message }) => [ref, message._id])

    const lineOf = ({ message, ref }: (typeof all)[number]): ChatLine => {
        const { senderId, senderName, sentAt, text, quote } = message
        const member = memberOfSender.get(senderId)
        /** One that has scrolled out of sight stands as its text. */
        const refSentAt = (instant: number, by: string) =>
            all.find(
                (other) =>
                    other.message.sentAt === instant &&
                    other.message.senderId === by
            )?.ref
        const corrects =
            message.correctsSentAt &&
            (refSentAt(message.correctsSentAt, senderId) ?? 'an older message')

        return {
            ref,
            at: `${withWeekday(calendarDayIn(sentAt, HOME_TIME_ZONE))} ${clock.format(sentAt)}`,
            sender: senderName || 'Unknown',
            ...(member && { member }),
            text,
            ...(quote && {
                answers: refSentAt(quote.sentAt, quote.senderId) ?? quote.text,
            }),
            ...(corrects && { corrects }),
        }
    }

    return {
        chat: {
            today: withWeekday(today),
            band: (await getOrganizationName(ctx, organizationId)) ?? '',
            members: members.map(({ ref, name }) => ({ ref, name })),
            slots: slots.map(({ name }) => name),
            events,
            earlier: all.slice(0, earlier.length).map(lineOf),
            fresh: all.slice(earlier.length).map(lineOf),
        },
        refs,
    }
}
