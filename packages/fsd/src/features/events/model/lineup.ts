import { calendarDayOf } from '@looney/domain/calendar-day'
import { DUTIES, isSlotOpen, lineupOn, type Duty } from '@looney/domain/event'
import type { UpcomingEvent } from './events'

export type LineupSlot = UpcomingEvent['lineup'][number]

export const DUTY_LABEL: Record<Duty, string> = {
    carryThere: 'Carry there',
    setup: 'Setup',
    carryBack: 'Carry back',
}

/** The slots an event shows. */
export function lineupOf({
    date,
    lineup,
}: Pick<UpcomingEvent, 'date' | 'lineup'>): LineupSlot[] {
    return lineupOn(
        date,
        lineup.map((slot) => ({
            ...slot,
            definitionArchivedOn:
                slot.definitionArchivedAt === null
                    ? null
                    : calendarDayOf(new Date(slot.definitionArchivedAt)),
        }))
    )
}

export function openSlotsOf(slots: LineupSlot[]): LineupSlot[] {
    return slots.filter(isSlotOpen)
}

/** What a person does at an event, such as `Drums: carry there, setup`. */
export function partOf(slots: LineupSlot[], userId: string): string[] {
    return slots
        .filter(({ person }) => person?._id === userId)
        .map((slot) => {
            const duties = DUTIES.filter((duty) => slot[duty]).map((duty) =>
                DUTY_LABEL[duty].toLowerCase()
            )

            return duties.length > 0
                ? `${slot.name}: ${duties.join(', ')}`
                : slot.name
        })
}
