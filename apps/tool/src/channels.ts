/** The names under which the preload script and the main process speak. */
export const CHANNELS = {
    ready: 'stage:ready',
    state: 'stage:state',
    beat: 'stage:beat',
    pair: 'stage:pair',
    unpair: 'stage:unpair',
    chooseSession: 'stage:choose-session',
    step: 'stage:step',
    pickSongByLetter: 'stage:pick-song-by-letter',
    pickSongBeside: 'stage:pick-song-beside',
    resetLyrics: 'stage:reset-lyrics',
    setAutoLyrics: 'stage:set-auto-lyrics',
    toggleFullScreen: 'stage:toggle-full-screen',
    listenAt: 'stage:listen-at',
} as const
