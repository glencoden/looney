import {
    countedLips,
    digestSession,
    outcomeOf,
    signUpTimes,
    waitOf,
} from '@looney/domain/analytics'
import type { Doc } from '../_generated/dataModel'
import type { QueryCtx } from '../_generated/server'
import { getSongLabel } from '../catalog/songModel'
import { listGuests } from '../karaoke/guestModel'
import { listSessionLips } from '../karaoke/lipModel'

export async function readSessionInsights(
    ctx: QueryCtx,
    session: Doc<'session'>
) {
    const lips = await listSessionLips(ctx, session._id)
    const guests = await listGuests(ctx, session._id)
    const { songs: _, ...digest } = digestSession(
        lips,
        session.legacyId === undefined ? guests.length : null
    )
    const called = countedLips(lips)
        .filter(({ status }) => status === 'sung' || status === 'no-show')
        .sort(byCall)

    return {
        _id: session._id,
        title: session.title,
        startsAt: session.startsAt,
        ...digest,
        signUpTimes: signUpTimes(lips),
        /** As they were called. Those without a time come last, by sign-up. */
        called: await Promise.all(
            called.map(async (lip) => ({
                _id: lip._id,
                song: await getSongLabel(ctx, lip.songId),
                singerName: lip.singerName,
                isNoShow: outcomeOf(lip.status) === 'noShow',
                liveAt: lip.liveAt ?? null,
                waitMs: waitOf(lip),
            }))
        ),
        feedback: guests.flatMap(({ _id, feedback }) =>
            feedback === '' ? [] : [{ guestId: _id, text: feedback }]
        ),
    }
}

function byCall(a: Doc<'lip'>, b: Doc<'lip'>) {
    return (
        (a.liveAt ?? Infinity) - (b.liveAt ?? Infinity) ||
        a.createdAt - b.createdAt
    )
}
