import type {
    StageBeat,
    StageState,
    StageTool,
} from '@looney/fsd/features/stage-screen'
import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { CHANNELS } from '../channels'

/** Keeps the last value, so that a listener that comes late starts with it. */
function relay<Value>(channel: string) {
    const listeners = new Set<(value: Value) => void>()
    let latest: { value: Value } | null = null

    ipcRenderer.on(channel, (_event: IpcRendererEvent, value: Value) => {
        latest = { value }
        listeners.forEach((listener) => listener(value))
    })

    return (listener: (value: Value) => void) => {
        listeners.add(listener)

        if (latest) {
            listener(latest.value)
        }

        return () => {
            listeners.delete(listener)
        }
    }
}

const { invoke, send } = ipcRenderer

const tool: StageTool = {
    onState: relay<StageState>(CHANNELS.state),
    onBeat: relay<StageBeat>(CHANNELS.beat),
    pair: (stageKey) => invoke(CHANNELS.pair, stageKey),
    unpair: () => send(CHANNELS.unpair),
    chooseSession: (sessionId) => send(CHANNELS.chooseSession, sessionId),
    step: (direction) => send(CHANNELS.step, direction),
    pickSongByLetter: (letter) => send(CHANNELS.pickSongByLetter, letter),
    pickSongBeside: (direction) => send(CHANNELS.pickSongBeside, direction),
    resetLyrics: () => send(CHANNELS.resetLyrics),
    setAutoLyrics: (isOn) => send(CHANNELS.setAutoLyrics, isOn),
    toggleFullScreen: () => send(CHANNELS.toggleFullScreen),
    listenAt: (address, port) => invoke(CHANNELS.listenAt, address, port),
}

contextBridge.exposeInMainWorld('stageTool', tool)
send(CHANNELS.ready)
