import type { TextBound } from '../text-bound'

export const LINEUP_SLOT_NOTE: TextBound = {
    field: 'lineupSlotNote',
    maxLength: 200,
    required: false,
}

export const DUTIES = ['carryThere', 'setup', 'carryBack'] as const

export type Duty = (typeof DUTIES)[number]

type Slot = {
    /** Null while its slot definition is in use. */
    definitionArchivedOn: string | null
    person: { isMember: boolean } | null
}

/**
 * Leaves out the slots whose definition was archived by the day of the event.
 * An event before that keeps them, as they were in use then.
 */
export function lineupOn<Candidate extends Slot>(
    eventDate: string,
    slots: readonly Candidate[]
): Candidate[] {
    return slots.filter(
        ({ definitionArchivedOn }) =>
            definitionArchivedOn === null || eventDate < definitionArchivedOn
    )
}

/** Someone who has left the organization no longer fills their slot. */
export function isSlotOpen({ person }: Pick<Slot, 'person'>): boolean {
    return !person?.isMember
}
