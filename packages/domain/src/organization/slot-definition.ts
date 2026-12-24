import type { TextBound } from '../text-bound'

export const SLOT_DEFINITION_NAME: TextBound = {
    field: 'slotDefinitionName',
    maxLength: 40,
    required: true,
}

export function isSameSlotName(a: string, b: string): boolean {
    return a.trim().toLowerCase() === b.trim().toLowerCase()
}
