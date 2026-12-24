import type { TextBound } from '../text-bound'

export const SCHEDULE_ITEM_TIME: TextBound = {
    field: 'scheduleItemTime',
    maxLength: 40,
    required: false,
}

export const SCHEDULE_ITEM_LABEL: TextBound = {
    field: 'scheduleItemLabel',
    maxLength: 120,
    required: true,
}

/** Offered while typing a schedule. Any other label is as good. */
export const COMMON_SCHEDULE_LABELS = [
    'Arrive',
    'Setup',
    'Soundcheck',
    'Dinner',
    'Play time',
    'Teardown',
] as const
