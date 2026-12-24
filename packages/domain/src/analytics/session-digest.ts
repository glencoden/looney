import type { LipStatus } from '../karaoke'
import {
    addTallies,
    emptyTally,
    outcomeOf,
    signUpsIn,
    type LipTally,
} from './outcome'

export type AnalysedLip<SongId> = {
    songId: SongId
    guestId?: string
    status: LipStatus
    isDemo: boolean
    createdAt: number
    /** Absent also on called lips of the old product. */
    liveAt?: number
}

/** From sign-up to stage, over the lips whose call was recorded. */
export type Waits = { count: number; totalMs: number; longestMs: number }

export type SongTally<SongId> = LipTally & { songId: SongId }

/** The guests who joined a session, and those of them who signed up. */
export type GuestCount = { joined: number; signedUp: number }

export type SessionDigest<SongId> = {
    lips: LipTally
    waits: Waits
    /** See `HALF_HOURS`. As long as its last sign-up needs. */
    signUpsByHalfHour: number[]
    /** Null for a session of the old product, which did not come with guests. */
    guests: GuestCount | null
    songs: SongTally<SongId>[]
}

const HALF_HOUR_MS = 30 * 60 * 1000

/**
 * How many half hours since the first sign-up are told apart. Everything after
 * them counts into one more.
 */
export const HALF_HOURS = 12

/** Demo lips count nowhere in analytics. */
export function countedLips<Lip extends { isDemo: boolean }>(
    lips: readonly Lip[]
): Lip[] {
    return lips.filter(({ isDemo }) => !isDemo)
}

/** Null for a lip that was not called, or whose call was not recorded. */
export function waitOf({
    status,
    createdAt,
    liveAt,
}: Pick<AnalysedLip<unknown>, 'status' | 'createdAt' | 'liveAt'>):
    number | null {
    const outcome = outcomeOf(status)
    const isCalled = outcome === 'sung' || outcome === 'noShow'

    return isCalled && liveAt !== undefined
        ? Math.max(0, liveAt - createdAt)
        : null
}

const noWaits = (): Waits => ({ count: 0, totalMs: 0, longestMs: 0 })

function sumWaits(waits: Iterable<Waits>): Waits {
    const sum = noWaits()

    for (const { count, totalMs, longestMs } of waits) {
        sum.count += count
        sum.totalMs += totalMs
        sum.longestMs = Math.max(sum.longestMs, longestMs)
    }

    return sum
}

export const averageWaitMs = ({ count, totalMs }: Waits): number | null =>
    count === 0 ? null : totalMs / count

/** When each lip that was not withdrawn signed up, in order. */
export function signUpTimes(lips: readonly AnalysedLip<unknown>[]): number[] {
    return countedLips(lips)
        .filter(({ status }) => status !== 'withdrawn')
        .map(({ createdAt }) => createdAt)
        .sort((a, b) => a - b)
}

function countByHalfHour(times: readonly number[]): number[] {
    const counts: number[] = []

    for (const time of times) {
        const index = Math.min(
            HALF_HOURS,
            Math.floor((time - times[0]!) / HALF_HOUR_MS)
        )

        while (counts.length <= index) {
            counts.push(0)
        }

        counts[index]! += 1
    }

    return counts
}

function sumSongs<SongId>(
    tallies: Iterable<SongTally<SongId>>
): SongTally<SongId>[] {
    const songs = new Map<SongId, SongTally<SongId>>()

    for (const tally of tallies) {
        const { songId } = tally

        songs.set(songId, {
            songId,
            ...addTallies(songs.get(songId) ?? emptyTally(), tally),
        })
    }

    return [...songs.values()]
}

/** `joinedGuests` is null where the guests are not known. */
export function digestSession<SongId>(
    lips: readonly AnalysedLip<SongId>[],
    joinedGuests: number | null
): SessionDigest<SongId> {
    const counted = countedLips(lips)
    const songs = sumSongs(
        counted.map(({ songId, status }) => ({
            songId,
            ...emptyTally(),
            [outcomeOf(status)]: 1,
        }))
    )

    return {
        lips: songs.reduce(addTallies, emptyTally()),
        waits: sumWaits(
            counted.flatMap((lip) => {
                const wait = waitOf(lip)

                return wait === null
                    ? []
                    : [{ count: 1, totalMs: wait, longestMs: wait }]
            })
        ),
        signUpsByHalfHour: countByHalfHour(signUpTimes(lips)),
        guests:
            joinedGuests === null ? null : countGuests(counted, joinedGuests),
        songs,
    }
}

function countGuests(
    counted: readonly AnalysedLip<unknown>[],
    joined: number
): GuestCount {
    return {
        joined,
        signedUp: new Set(
            counted.flatMap(({ guestId, status }) =>
                guestId === undefined || status === 'withdrawn' ? [] : [guestId]
            )
        ).size,
    }
}

export type DigestSum<SongId> = {
    /** Those with a sign-up. */
    sessions: number
    sessionsWithoutSignUps: number
    lips: LipTally
    waits: Waits
    /** Over all sessions, each from its own first sign-up. */
    signUpsByHalfHour: number[]
    /** Over the sessions whose guests are known. Null where there are none. */
    guests: (GuestCount & { sessions: number }) | null
    songs: SongTally<SongId>[]
}

export function sumDigests<SongId>(
    digests: readonly SessionDigest<SongId>[]
): DigestSum<SongId> {
    const sessions = digests.filter(({ lips }) => signUpsIn(lips) > 0)
    const guests = sessions.flatMap((digest) => digest.guests ?? [])

    return {
        sessions: sessions.length,
        sessionsWithoutSignUps: digests.length - sessions.length,
        lips: digests.map(({ lips }) => lips).reduce(addTallies, emptyTally()),
        waits: sumWaits(digests.map(({ waits }) => waits)),
        signUpsByHalfHour: digests.reduce<number[]>(
            (sum, { signUpsByHalfHour }) =>
                Array.from(
                    { length: Math.max(sum.length, signUpsByHalfHour.length) },
                    (_, index) =>
                        (sum[index] ?? 0) + (signUpsByHalfHour[index] ?? 0)
                ),
            []
        ),
        guests:
            guests.length === 0
                ? null
                : {
                      sessions: guests.length,
                      joined: guests.reduce(
                          (sum, { joined }) => sum + joined,
                          0
                      ),
                      signedUp: guests.reduce(
                          (sum, { signedUp }) => sum + signedUp,
                          0
                      ),
                  },
        songs: sumSongs(digests.flatMap((digest) => digest.songs)),
    }
}
