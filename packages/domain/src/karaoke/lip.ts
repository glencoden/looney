import type { TextBound } from '../text-bound'

export const LIP_STATUSES = [
    'waiting',
    'up-next',
    'live',
    'sung',
    'no-show',
    'withdrawn',
] as const

export type LipStatus = (typeof LIP_STATUSES)[number]

/** The statuses of the lips that are ordered, in the order they are called. */
export const QUEUED_LIP_STATUSES = ['up-next', 'waiting'] as const

export type QueuedLipStatus = (typeof QUEUED_LIP_STATUSES)[number]

export const SINGER_NAME: TextBound = {
    field: 'singerName',
    maxLength: 80,
    required: true,
}

const FOLLOWING: Record<LipStatus, readonly LipStatus[]> = {
    waiting: ['up-next', 'live', 'withdrawn'],
    'up-next': ['waiting', 'live', 'withdrawn'],
    live: ['waiting', 'up-next', 'sung', 'no-show'],
    sung: [],
    'no-show': [],
    withdrawn: [],
}

/** Undoing a withdrawal is no step forward and so not among these. */
export function canLipBecome(from: LipStatus, to: LipStatus): boolean {
    return FOLLOWING[from].includes(to)
}

export function isQueued(status: LipStatus): status is QueuedLipStatus {
    return status === 'waiting' || status === 'up-next'
}

/** Whether a lip still has its turn ahead of it or is having it. */
export function isLipOpen(status: LipStatus): boolean {
    return isQueued(status) || status === 'live'
}

const NO_SHOW_MS = 3 * 60 * 1000

/** What the live lip becomes when the next one is called. */
export function retiredLipStatus(
    liveAt: number,
    now: number
): 'sung' | 'no-show' {
    return now - liveAt < NO_SHOW_MS ? 'no-show' : 'sung'
}
