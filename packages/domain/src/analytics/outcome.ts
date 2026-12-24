import type { LipStatus } from '../karaoke'

/** What had become of a lip when its session ended. */
export const LIP_OUTCOMES = [
    'sung',
    'noShow',
    'notCalled',
    'withdrawn',
] as const

export type LipOutcome = (typeof LIP_OUTCOMES)[number]

export type LipTally = Record<LipOutcome, number>

const OUTCOME_OF: Record<LipStatus, LipOutcome> = {
    waiting: 'notCalled',
    'up-next': 'notCalled',
    // Ending a session leaves no lip live.
    live: 'sung',
    sung: 'sung',
    'no-show': 'noShow',
    withdrawn: 'withdrawn',
}

export const outcomeOf = (status: LipStatus): LipOutcome => OUTCOME_OF[status]

export const emptyTally = (): LipTally => ({
    sung: 0,
    noShow: 0,
    notCalled: 0,
    withdrawn: 0,
})

export function addTallies(a: LipTally, b: LipTally): LipTally {
    return {
        sung: a.sung + b.sung,
        noShow: a.noShow + b.noShow,
        notCalled: a.notCalled + b.notCalled,
        withdrawn: a.withdrawn + b.withdrawn,
    }
}

/** A withdrawn lip is no sign-up: nobody waits for its turn. */
export const signUpsIn = ({ sung, noShow, notCalled }: LipTally) =>
    sung + noShow + notCalled

/** A no-show was called as well. */
export const callsIn = ({ sung, noShow }: LipTally) => sung + noShow

/** From 0 to 1. Null where there is nothing to have a share of. */
export const shareOf = (part: number, whole: number): number | null =>
    whole === 0 ? null : part / whole
