import { signUpsIn, sumDigests } from '@looney/domain/analytics'
import type { Doc, Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import { listSetlists, listSetlistSongIds } from '../catalog/setlistModel'
import { getSong, getSongFacts } from '../catalog/songModel'
import { getSession } from '../karaoke/sessionModel'
import { listSessionDigests } from './sessionDigestModel'

export async function readOverview(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    period: { from: number | null; until: number | null }
) {
    const { digests, hasMore } = await listSessionDigests(
        ctx,
        organizationId,
        period
    )
    const { songs, ...sums } = sumDigests(digests)
    const sessions = await Promise.all(
        digests.map(({ sessionId }) =>
            getSession(ctx, organizationId, sessionId)
        )
    )

    return {
        ...sums,
        /** There are earlier sessions in the period that are not counted. */
        hasMore,
        songs: await Promise.all(
            songs.map(async ({ songId, ...lips }) => ({
                ...(await getSongFacts(ctx, songId)),
                lips,
            }))
        ),
        ...(await listUnrequested(
            ctx,
            organizationId,
            sessions,
            new Set(songs.map(({ songId }) => songId))
        )),
        /** Those with a sign-up, the latest first. */
        perSession: digests.flatMap(({ lips }, index) => {
            const session = sessions[index]

            return session && signUpsIn(lips) > 0
                ? [
                      {
                          _id: session._id,
                          title: session.title,
                          startsAt: session.startsAt,
                          lips,
                      },
                  ]
                : []
        }),
    }
}

/**
 * The songs nobody signed up for though a session offered them: those in the
 * setlists of these sessions as they are now, since no earlier state is kept.
 */
async function listUnrequested(
    ctx: QueryCtx,
    organizationId: Id<'organization'>,
    sessions: (Doc<'session'> | null)[],
    requested: Set<Id<'song'>>
) {
    const used = new Set(sessions.map((session) => session?.setlistId))
    const setlists = (await listSetlists(ctx, organizationId)).filter(
        ({ _id }) => used.has(_id)
    )
    const setlistsOf = new Map<Id<'song'>, string[]>()

    for (const setlist of setlists) {
        for (const songId of await listSetlistSongIds(ctx, setlist._id)) {
            if (!requested.has(songId)) {
                setlistsOf.set(songId, [
                    ...(setlistsOf.get(songId) ?? []),
                    setlist.title,
                ])
            }
        }
    }

    // Each song is read once, however many setlists hold it.
    const songs = await Promise.all(
        [...setlistsOf].map(async ([songId, titles]) => {
            const song = await getSong(ctx, organizationId, songId)

            return (
                song && {
                    _id: song._id,
                    artist: song.artist,
                    title: song.title,
                    setlists: titles,
                }
            )
        })
    )

    return {
        /** How many setlists `unrequested` was looked for in. */
        setlistCount: setlists.length,
        unrequested: songs.flatMap((song) => song ?? []),
    }
}
