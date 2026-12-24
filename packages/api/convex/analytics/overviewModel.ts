import { signUpsIn, sumDigests } from '@looney/domain/analytics'
import type { Doc, Id } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import { listSetlists, listSetlistSongs } from '../catalog/setlistModel'
import { getSongFacts } from '../catalog/songModel'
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
    const songs = new Map<
        Id<'song'>,
        { _id: Id<'song'>; artist: string; title: string; setlists: string[] }
    >()

    for (const setlist of setlists) {
        for (const { _id, artist, title } of await listSetlistSongs(
            ctx,
            organizationId,
            setlist._id
        )) {
            if (!requested.has(_id)) {
                songs.set(_id, {
                    _id,
                    artist,
                    title,
                    setlists: [
                        ...(songs.get(_id)?.setlists ?? []),
                        setlist.title,
                    ],
                })
            }
        }
    }

    return {
        /** How many setlists `unrequested` was looked for in. */
        setlistCount: setlists.length,
        unrequested: [...songs.values()],
    }
}
