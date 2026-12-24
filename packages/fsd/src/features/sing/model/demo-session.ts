import { countSongTurns } from '@looney/domain/karaoke'
import { useEffect, useReducer } from 'react'
import { demoReducer, queueOf, startDemo } from '../lib/demo'
import { DEMO_SONGS } from '../lib/demo-songs'
import type { GuestSession } from './guest-session'

const STEP_MS = 7000

/** The demo: a session on this phone alone, with a band that moves on by itself. */
export function useDemoSession(): GuestSession {
    const [state, act] = useReducer(demoReducer, null, startDemo)

    useEffect(() => {
        const timer = setInterval(() => act({ kind: 'step' }), STEP_MS)

        return () => clearInterval(timer)
    }, [])

    return {
        isDemo: true,
        title: 'Demo',
        band: 'Looneytunez',
        startsAt: 0,
        endedAt: null,
        songs: DEMO_SONGS,
        queue: queueOf(state.lips).map(({ _id }) => _id),
        turns: countSongTurns(state.lips),
        lips: state.lips
            .filter(({ isMine }) => isMine)
            .map(({ _id, songId, singerName, status }) => ({
                _id,
                song: DEMO_SONGS.find((song) => song._id === songId)!,
                singerName,
                status,
                isPending: false,
            })),
        feedback: state.feedback,
        singerName: state.singerName,
        isGuest: true,
        isCutOff: false,
        joinLink: null,
        failure: null,
        dismissFailure: () => {},
        signUp: (song, singerName) =>
            act({ kind: 'sign-up', songId: song._id, singerName }),
        withdraw: (lip) => act({ kind: 'withdraw', lipId: lip._id }),
        sendFeedback: async (feedback) => act({ kind: 'feedback', feedback }),
    }
}
