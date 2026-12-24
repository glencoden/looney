import { api } from '../_generated/api'
import type { Id } from '../_generated/dataModel'
import { createTest, seedOrganization, type Test } from '../lib/test.setup'

const { session, board, guest } = api.karaoke

export const HOUR = 60 * 60 * 1000
export const MINUTE = 60 * 1000

/** A band with a setlist of five songs, `songs`, and one more that is not in it. */
export async function seedKaraoke(t: Test = createTest(), slug?: string) {
    const band = await seedOrganization(t, slug)
    const { organizationId, admin, member } = band
    const setlistId = await admin.as.mutation(api.catalog.setlist.create, {
        organizationId,
        title: 'Summer',
    })
    const addSong = (title: string) =>
        admin.as.mutation(api.catalog.song.create, {
            organizationId,
            artist: 'Artist',
            title,
            genre: 'Pop',
            lyrics: 'La la',
        })
    const songs: Id<'song'>[] = []

    for (const title of ['A', 'B', 'C', 'D', 'E']) {
        const songId = await addSong(title)

        await admin.as.mutation(api.catalog.setlist.setSong, {
            organizationId,
            setlistId,
            songId,
            isIncluded: true,
        })
        songs.push(songId)
    }

    const readBoard = async (sessionId: string) =>
        (await member.as.query(board.read, { organizationId, sessionId }))!

    return {
        ...band,
        t,
        setlistId,
        songs,
        otherSong: await addSong('Other'),
        readBoard,
        open: (
            given: {
                title?: string
                startsAt?: number
                eventId?: Id<'event'>
                hideFavorites?: boolean
            } = {}
        ) =>
            member.as.mutation(session.create, {
                organizationId,
                title: 'Karaoke',
                setlistId,
                hideFavorites: false,
                ...given,
            }),
        join: async (sessionId: string) => {
            const { joinCode } = (await readBoard(sessionId)).session
            const { guestToken } = await t.mutation(guest.join, { joinCode })

            return { joinCode, guestToken }
        },
        /** The singer names of a session's board, as `live|up next|waiting`. */
        namesOn: async (sessionId: string) => {
            const { live, upNext, waiting } = await readBoard(sessionId)

            return [live ? [live] : [], upNext, waiting]
                .map((lips) => lips.map((lip) => lip.singerName).join(''))
                .join('|')
        },
        addDemo: (sessionId: Id<'session'>, singerName: string) =>
            member.as.mutation(board.addDemo, {
                organizationId,
                sessionId,
                songId: songs[0]!,
                singerName,
            }),
    }
}
