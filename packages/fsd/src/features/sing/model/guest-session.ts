import type { SongTurns } from '@looney/domain/karaoke'
import type { MyLip } from '../lib/standing'

export type Song = {
    _id: string
    artist: string
    title: string
    genre: string
    isFavorite: boolean
}

/** An act of the guest that the session turned down, kept until dismissed. */
export type Failure = {
    kind: 'sign-up' | 'withdraw'
    song: { _id: string; title: string }
    error: unknown
}

/**
 * A session as a guest has it in hand, whether it runs on a server or as the
 * demo. Acts take effect at once: `lips` already holds what was signed up or
 * withdrawn a moment ago, and what the session turns down lands in `failure`.
 */
export type GuestSession = {
    isDemo: boolean
    title: string
    band: string
    startsAt: number
    endedAt: number | null
    songs: Song[]
    /** The ids of the lips still to be called, the next one first. */
    queue: string[]
    turns: Map<string, SongTurns>
    lips: MyLip[]
    feedback: string
    /** The name last sung under on this phone. */
    singerName: string
    /** Whether this phone is a guest of the session and so may act. */
    isGuest: boolean
    isCutOff: boolean
    /** Null where there is nothing to scan. */
    joinLink: string | null
    failure: Failure | null
    dismissFailure: () => void
    signUp: (song: Song, singerName: string) => void
    withdraw: (lip: MyLip) => void
    /** Resolves once the session has it. */
    sendFeedback: (feedback: string) => Promise<void>
}
