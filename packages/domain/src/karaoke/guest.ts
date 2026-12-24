import type { RefusalCode } from '../refusal'
import type { TextBound } from '../text-bound'
import { isLipOpen, type LipStatus } from './lip'

export const GUEST_FEEDBACK: TextBound = {
    field: 'guestFeedback',
    maxLength: 2000,
    required: false,
}

/** How many open lips a guest may have. */
export const GUEST_LIP_LIMIT = 3

/**
 * Beyond any hall. They keep what a stranger with the join code can add to a
 * session within what one query reads.
 */
export const SESSION_GUEST_LIMIT = 2000
export const SESSION_LIP_LIMIT = 3000

type LipOfSong<SongId> = { songId: SongId; status: LipStatus }

/** Why a guest with these lips may not sign up for the song. Null if they may. */
export function signUpRefusal<SongId>(
    lips: readonly LipOfSong<SongId>[],
    songId: SongId
): Extract<RefusalCode, 'SONG_ALREADY_CHOSEN' | 'LIP_LIMIT_REACHED'> | null {
    const open = lips.filter(({ status }) => isLipOpen(status))

    if (open.some((lip) => lip.songId === songId)) {
        return 'SONG_ALREADY_CHOSEN'
    }

    return open.length >= GUEST_LIP_LIMIT ? 'LIP_LIMIT_REACHED' : null
}

export type SongTurns = { open: number; sung: number }

/**
 * How often each song of a session is still to come or on, and how often it
 * was sung. A song nobody signed up for is absent.
 */
export function countSongTurns<SongId>(
    lips: Iterable<LipOfSong<SongId>>
): Map<SongId, SongTurns> {
    const turns = new Map<SongId, SongTurns>()

    for (const { songId, status } of lips) {
        const isOpen = isLipOpen(status)

        if (isOpen || status === 'sung') {
            const { open, sung } = turns.get(songId) ?? { open: 0, sung: 0 }

            turns.set(songId, {
                open: open + Number(isOpen),
                sung: sung + Number(!isOpen),
            })
        }
    }

    return turns
}
