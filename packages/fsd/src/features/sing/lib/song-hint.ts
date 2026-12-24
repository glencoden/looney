import type { SongTurns } from '@looney/domain/karaoke'

/** What a guest should know before choosing a song others have chosen. */
export type SongHint = { kind: 'sung' } | { kind: 'queued'; count: number }

/**
 * A song that was sung is unlikely to be called again, so that comes first;
 * one that waits in the queue is only less likely. `ownOpen` is the guest's
 * own open lips of the song, which are no news to them.
 */
export function songHint(
    turns: SongTurns | undefined,
    ownOpen: number
): SongHint | null {
    if (!turns) {
        return null
    }

    if (turns.sung > 0) {
        return { kind: 'sung' }
    }

    const count = turns.open - ownOpen

    return count > 0 ? { kind: 'queued', count } : null
}
