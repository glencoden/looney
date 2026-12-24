/**
 * The note signal: a plugin beside the instruments sends three datagrams when a
 * note begins and three when it ends. The begin moves the lyrics on by one
 * syllable, the end does nothing.
 *
 * Only the count tells the datagrams apart. Nothing in them is read, and
 * nothing finds the way back after a lost or doubled one: from then on begins
 * and ends are cut in the wrong places, until the count starts over. This is
 * how the band's signal has always been read on stage, so it is not to be made
 * cleverer here.
 */
export const DATAGRAMS_PER_PHASE = 3

/** The datagrams of the current note, as hex. */
export type NoteSignal = { begin: readonly string[]; end: readonly string[] }

export const NOTE_SIGNAL_START: NoteSignal = { begin: [], end: [] }

export type DatagramReading = {
    phase: 'begin' | 'end'
    /** Which of its phase's datagrams it was taken for, from 1. */
    part: number
    /** Whether it completed a begin, which moves the lyrics on. */
    isStep: boolean
    /** Whether it completed a note whose begin and end seem not to belong together. */
    isMismatch: boolean
}

/** `hex` is the datagram's bytes in lower case. */
export function readDatagram(
    { begin, end }: NoteSignal,
    hex: string
): { signal: NoteSignal; reading: DatagramReading } {
    if (begin.length < DATAGRAMS_PER_PHASE) {
        const nextBegin = [...begin, hex]

        return {
            signal: { begin: nextBegin, end },
            reading: {
                phase: 'begin',
                part: nextBegin.length,
                isStep: nextBegin.length === DATAGRAMS_PER_PHASE,
                isMismatch: false,
            },
        }
    }

    const nextEnd = [...end, hex]
    const isComplete = nextEnd.length === DATAGRAMS_PER_PHASE

    return {
        signal: isComplete ? NOTE_SIGNAL_START : { begin, end: nextEnd },
        reading: {
            phase: 'end',
            part: nextEnd.length,
            isStep: false,
            isMismatch: isComplete && isPitchHigher(begin, nextEnd),
        },
    }
}

/**
 * The second datagrams are thought to carry the pitch. An end whose bytes sort
 * above its begin's goes unnoticed: that, too, is as it has always been.
 */
function isPitchHigher(begin: readonly string[], end: readonly string[]) {
    return begin[1]! > end[1]!
}
