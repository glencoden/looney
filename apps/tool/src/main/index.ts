import {
    app,
    ipcMain,
    Menu,
    powerSaveBlocker,
    type BrowserWindow,
    type IpcMainEvent,
    type IpcMainInvokeEvent,
} from 'electron'
import { randomUUID } from 'node:crypto'
import { arch, platform, release } from 'node:os'
import { join } from 'node:path'
import { CHANNELS } from '../channels'
import { declareAppProtocol, serveApp } from './app-protocol'
import {
    checkStageKey,
    StageFeed,
    uploadLog,
    type StageOrganization,
    type StageSession,
    type StageSong,
} from './feed'
import { KeptFile } from './kept-file'
import { openStageKey, sealStageKey } from './key-store'
import { LogFile } from './log-file'
import { LogUpload, type UploadPlace } from './log-upload'
import { buildMenu } from './menu'
import { isListenable, NoteSocket } from './note-socket'
import type { Clock } from './performance'
import { StageController } from './stage-controller'
import { createStageWindow } from './stage-window'

const CONVEX_URL = import.meta.env.MAIN_VITE_CONVEX_URL
const SING_URL = import.meta.env.MAIN_VITE_SING_URL

const UPLOAD_EVERY_MS = 10_000

type Settings = {
    machineId: string
    udp: { address: string; port: number }
    sealedStageKey: string | null
    /** The session shown last. */
    sessionId: string | null
}

/** What the screen needs to go on without a connection. */
type Cache = {
    organization: StageOrganization | null
    session: StageSession | null
    songs: StageSong[]
}

const EMPTY_CACHE: Cache = { organization: null, session: null, songs: [] }

function start() {
    const began = performance.now()
    const clock: Clock = {
        now: () => Date.now(),
        ms: () => performance.now() - began,
    }
    const inUserData = (name: string) => join(app.getPath('userData'), name)
    const logDirectory = inUserData('logs')
    const report = (where: string) => (error: unknown) =>
        log.recordError(where, error)

    const settings = new KeptFile<Settings>(
        inUserData('settings.json'),
        {
            machineId: randomUUID(),
            udp: { address: '0.0.0.0', port: 5555 },
            sealedStageKey: null,
            sessionId: null,
        },
        (error) => report('settings')(error)
    )
    const cache = new KeptFile<Cache>(
        inUserData('cache.json'),
        EMPTY_CACHE,
        (error) => report('cache')(error)
    )
    const uploadPlace = new KeptFile<{ place: UploadPlace | null }>(
        inUserData('upload.json'),
        { place: null },
        (error) => report('upload place')(error)
    )

    // A machine id made up just now has to be kept too.
    settings.change({})

    const run = {
        runId: randomUUID(),
        machineId: settings.value.machineId,
        version: app.getVersion(),
        system: `${platform()} ${release()} ${arch()}`,
    }
    const log = new LogFile({
        directory: logDirectory,
        run,
        clock,
        // Not into the log, which is what fails here.
        onProblem: (error) => console.error(error),
    })

    process.on('uncaughtException', report('main'))
    process.on('unhandledRejection', report('main'))

    let window: BrowserWindow | null = null
    let replayLog: LogFile | null = null
    let stageKey: string | null = null
    let feed: StageFeed | null = null
    let powerSaveId: number | null = null

    const send = (channel: string, value: unknown) => {
        if (window && !window.isDestroyed()) {
            window.webContents.send(channel, value)
        }
    }

    const controller = new StageController({
        clock,
        record: log.record,
        recordReplay: (event) => replayLog?.record(event) ?? 0,
        showState: (state) => {
            send(CHANNELS.state, state)
            keepAwake(controller.isShowingSession)
        },
        showBeat: (beat) => send(CHANNELS.beat, beat),
        singUrl: SING_URL,
        version: run.version,
        machineId: run.machineId,
        onSessionShown: (sessionId) => {
            settings.change({ sessionId })
            feed?.showSession(sessionId)
        },
    })

    function keepAwake(isNeeded: boolean) {
        if (isNeeded && powerSaveId === null) {
            powerSaveId = powerSaveBlocker.start('prevent-display-sleep')
        } else if (!isNeeded && powerSaveId !== null) {
            powerSaveBlocker.stop(powerSaveId)
            powerSaveId = null
        }
    }

    // The band's data

    function connect(key: string) {
        feed?.close()
        stageKey = key
        feed = new StageFeed(CONVEX_URL, key, {
            onOrganization: (organization) => {
                cache.change({ organization })
                controller.setOrganization(organization)
            },
            onSession: (session) => {
                cache.change({ session })
                controller.setSession(session)
            },
            onSongs: (songs) => {
                cache.change({ songs })
                controller.setSongs(songs)
            },
            onOnline: (isOnline) => controller.setOnline(isOnline),
            onKeyRefused: () => {
                log.recordError('pairing', 'The stage key no longer works')
                disconnect('refused')
            },
            onError: (where, error) => log.recordError(where, error),
        })
        controller.setPairing('paired')
    }

    function resumeFromCache() {
        const { organization, session, songs } = cache.value

        controller.resumeSession(settings.value.sessionId)
        controller.setSongs(songs)

        if (organization) {
            controller.setOrganization(organization)

            if (session && session._id === settings.value.sessionId) {
                controller.setSession(session)
            }
        }
    }

    function disconnect(pairing: 'unpaired' | 'refused') {
        feed?.close()
        feed = null
        stageKey = null
        settings.change({ sealedStageKey: null, sessionId: null })
        cache.change(EMPTY_CACHE)
        controller.setPairing(pairing)
    }

    async function pair(typed: string): Promise<boolean | null> {
        const key = typed.trim()

        try {
            if (!(await checkStageKey(CONVEX_URL, key))) {
                return false
            }
        } catch (error) {
            log.recordError('pairing', error)

            return null
        }

        cache.change(EMPTY_CACHE)
        connect(key)

        try {
            settings.change({ sealedStageKey: await sealStageKey(key) })
        } catch (error) {
            // It works for tonight and has to be pasted again next time.
            log.recordError('pairing', error)
        }

        return true
    }

    // Diagnostics

    const upload = new LogUpload({
        directory: logDirectory,
        place: uploadPlace.value.place,
        keepPlace: (place) => uploadPlace.change({ place }),
        send: (batch) =>
            uploadLog(CONVEX_URL, { stageKey: stageKey ?? '', ...batch }),
        onProblem: report('upload'),
    })

    setInterval(() => {
        if (stageKey && controller.isOnline) {
            void upload.run()
        }
    }, UPLOAD_EVERY_MS)

    // The note signal

    const socket = new NoteSocket(
        (datagram, from) => controller.receive(datagram, from),
        (status) => controller.setUdp(status)
    )

    async function listenAt(address: string, port: number) {
        if (!isListenable(address, port)) {
            return false
        }

        settings.change({ udp: { address, port } })

        return socket.listen(address, port)
    }

    // The screen

    const isFromScreen = ({ sender }: IpcMainEvent | IpcMainInvokeEvent) =>
        sender === window?.webContents
    const on = (channel: string, act: (value: unknown) => void) =>
        ipcMain.on(channel, (event, value: unknown) => {
            if (isFromScreen(event)) {
                act(value)
            }
        })
    const answer = <Answer>(
        channel: string,
        act: (...values: unknown[]) => Promise<Answer>
    ) =>
        ipcMain.handle(channel, (event, ...values: unknown[]) => {
            if (!isFromScreen(event)) {
                throw new Error('Not the stage screen')
            }

            return act(...values)
        })
    const directionOf = (value: unknown) =>
        value === 'previous' ? 'previous' : 'next'

    on(CHANNELS.ready, () => controller.screenLoaded())
    on(CHANNELS.unpair, () => disconnect('unpaired'))
    on(CHANNELS.chooseSession, (sessionId) =>
        controller.chooseSession(
            typeof sessionId === 'string' ? sessionId : null
        )
    )
    on(CHANNELS.step, (direction) => controller.step(directionOf(direction)))
    on(CHANNELS.pickSongByLetter, (letter) =>
        controller.pickSongByLetter(String(letter))
    )
    on(CHANNELS.pickSongBeside, (direction) =>
        controller.pickSongBeside(directionOf(direction))
    )
    on(CHANNELS.resetLyrics, () => controller.resetLyrics())
    on(CHANNELS.setAutoLyrics, (isOn) =>
        controller.setAutoLyrics(isOn === true)
    )
    on(CHANNELS.toggleFullScreen, () =>
        window?.setFullScreen(!window.isFullScreen())
    )
    answer(CHANNELS.pair, (key) => pair(String(key)))
    answer(CHANNELS.listenAt, (address, port) =>
        listenAt(String(address), Number(port))
    )

    serveApp(join(import.meta.dirname, '../renderer'))
    window = createStageWindow({
        shouldAskBeforeClosing: () => controller.hasRunningSession,
        onProblem: (where, error) => log.recordError(where, error),
    })
    window.on('enter-full-screen', () => controller.setFullScreen(true))
    window.on('leave-full-screen', () => controller.setFullScreen(false))
    Menu.setApplicationMenu(
        buildMenu({
            window,
            logDirectory,
            startReplay: (title, entries, speed) => {
                replayLog?.flushAtExit()
                replayLog = new LogFile({
                    directory: inUserData('replays'),
                    run: { ...run, runId: randomUUID() },
                    clock,
                    onProblem: report('replay'),
                })
                controller.startReplay(title, entries, speed)
            },
            stopReplay: () => controller.stopReplay(),
            onProblem: report('replay'),
        })
    )

    app.on('second-instance', () => {
        window?.restore()
        window?.focus()
    })
    app.on('will-quit', () => {
        socket.close()
        feed?.close()
        controller.dispose()

        for (const file of [log, replayLog, settings, cache, uploadPlace]) {
            file?.flushAtExit()
        }
    })

    const { sealedStageKey, udp } = settings.value

    void socket.listen(udp.address, udp.port)

    if (sealedStageKey) {
        openStageKey(sealedStageKey).then(
            (key) => {
                connect(key)
                resumeFromCache()
            },
            (error) => {
                log.recordError('pairing', error)
                controller.setPairing('unpaired')
            }
        )
    } else {
        controller.setPairing('unpaired')
    }
}

declareAppProtocol()

// Beside the installed app, with settings of its own.
if (!app.isPackaged && !app.commandLine.hasSwitch('user-data-dir')) {
    app.setPath('userData', `${app.getPath('userData')} Dev`)
}

if (app.requestSingleInstanceLock()) {
    app.on('window-all-closed', () => app.quit())
    void app.whenReady().then(start)
} else {
    app.quit()
}
