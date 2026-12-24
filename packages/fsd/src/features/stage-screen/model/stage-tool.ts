import type { LyricsLine } from '@looney/domain/catalog'
import type { LyricsPlace, StepDirection } from '@looney/domain/stage'

/** What fills the stage screen. The tool decides it; the screen only draws. */
export type StageView =
    | { name: 'loading' }
    | { name: 'pairing'; isKeyRefused: boolean }
    | { name: 'no-session'; band: string }
    | {
          name: 'choose-session'
          band: string
          sessions: { _id: string; title: string; startsAt: number }[]
      }
    | {
          name: 'countdown'
          title: string
          startsAt: number
          joinUrl: string
      }
    | { name: 'home'; title: string; joinUrl: string }
    /** Between the call and the first note. */
    | { name: 'call'; singerName: string; artist: string; title: string }
    | {
          name: 'lyrics'
          /** Changes with every performance, also of the same song. */
          id: string
          singerName: string | null
          artist: string
          title: string
          lines: readonly LyricsLine[]
          joinUrl: string | null
      }
    | { name: 'ended'; title: string }

export type StageStatus = {
    version: string
    machineId: string
    band: string | null
    isOnline: boolean
    /** Follows the board and the notes. Off, only the keys move the screen. */
    isAutoLyrics: boolean
    isFullScreen: boolean
    canChooseSession: boolean
    udp: {
        isListening: boolean
        address: string
        port: number
        problem: string | null
    }
    replay: { title: string; speed: number } | null
}

export type StageState = { view: StageView; status: StageStatus }

/** What changes with a note. It travels apart from the rest to be quick. */
export type StageBeat = {
    place: LyricsPlace
    /** Since the tool was started. */
    noteCount: number
}

type Unsubscribe = () => void

/**
 * The stage screen's only way out. In the tool the preload script provides it,
 * so everything here has to survive being copied between processes.
 */
export type StageTool = {
    /** Calls back at once with what is, then with every change. */
    onState: (listener: (state: StageState) => void) => Unsubscribe
    onBeat: (listener: (beat: StageBeat) => void) => Unsubscribe
    /** Answers whether the key opened an organization, null if nobody could say. */
    pair: (stageKey: string) => Promise<boolean | null>
    unpair: () => void
    chooseSession: (sessionId: string | null) => void
    step: (direction: StepDirection) => void
    /** The first song whose artist begins with the letter. */
    pickSongByLetter: (letter: string) => void
    pickSongBeside: (direction: StepDirection) => void
    resetLyrics: () => void
    setAutoLyrics: (isOn: boolean) => void
    toggleFullScreen: () => void
    /** Answers whether the tool listens there now. */
    listenAt: (address: string, port: number) => Promise<boolean>
}
