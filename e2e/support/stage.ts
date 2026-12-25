import type { Page } from '@playwright/test'
import { DATAGRAMS_PER_PHASE } from '@looney/domain/stage'
import type {
    StageBeat,
    StageState,
    StageTool,
} from '@looney/fsd/features/stage-screen'
import { createSocket } from 'node:dgram'
import { checkStageKey, StageFeed } from '../../apps/tool/src/main/feed'
import { NoteSocket } from '../../apps/tool/src/main/note-socket'
import { StageController } from '../../apps/tool/src/main/stage-controller'
import { CONVEX_URL, SING_URL, STAGE_URL } from './environment'

const HOST = '127.0.0.1'

type Calls = Pick<StageTool, 'pair' | 'chooseSession'>
type StageWindow = Window & {
    stageTool: Partial<StageTool>
    showOnStage: (kind: 'state' | 'beat', value: unknown) => void
    callStage: (name: keyof Calls | 'ready', value?: unknown) => Promise<never>
}

/**
 * The stage app without Electron: its page in a browser, and in this process
 * the parts of its main process that decide what the page shows. What stands
 * in for the shell is the way between the two, and the kept stage key.
 */
export async function openStage(page: Page) {
    let feed: StageFeed | null = null

    const show = (kind: 'state' | 'beat', value: StageState | StageBeat) => {
        page.evaluate(
            ([kind, value]) =>
                (window as unknown as StageWindow).showOnStage?.(kind, value),
            [kind, value] as const
        ).catch(() => {
            // The page is loading, and asks once it has, or is closed.
        })
    }
    const controller = new StageController({
        clock: { now: () => Date.now(), ms: () => performance.now() },
        record: () => 0,
        recordReplay: () => 0,
        showState: (state) => show('state', state),
        showBeat: (beat) => show('beat', beat),
        singUrl: SING_URL,
        version: 'e2e',
        machineId: 'e2e',
        onSessionShown: (sessionId) => feed?.showSession(sessionId),
    })

    async function pair(stageKey: string) {
        const isValid = await checkStageKey(CONVEX_URL, stageKey.trim())

        if (isValid) {
            feed = new StageFeed(CONVEX_URL, stageKey.trim(), {
                onOrganization: (it) => controller.setOrganization(it),
                onSession: (it) => controller.setSession(it),
                onSongs: (it) => controller.setSongs(it),
                onOnline: (it) => controller.setOnline(it),
                onKeyRefused: () => controller.setPairing('refused'),
                onError: (where, error) => console.error(where, error),
            })
            controller.setPairing('paired')
        }

        return isValid
    }

    let port = 0
    const socket = new NoteSocket(
        (datagram, from) => controller.receive(datagram, from),
        (status) => {
            port = status.port
            controller.setUdp(status)
        }
    )

    await socket.listen(HOST, 0)
    controller.setPairing('unpaired')

    await page.exposeFunction('callStage', (name: string, value: unknown) => {
        if (name === 'pair') {
            return pair(String(value))
        }

        if (name === 'chooseSession') {
            return controller.chooseSession(
                value === null ? null : String(value)
            )
        }

        return controller.screenLoaded()
    })
    await page.addInitScript(() => {
        const stage = window as unknown as StageWindow
        const latest: Record<string, unknown> = {}
        const listeners: Record<string, Set<(value: never) => void>> = {
            state: new Set(),
            beat: new Set(),
        }
        const relay = (kind: string) => (listener: (value: never) => void) => {
            listeners[kind]!.add(listener)

            if (kind in latest) {
                listener(latest[kind] as never)
            }

            return () => void listeners[kind]!.delete(listener)
        }

        stage.showOnStage = (kind, value) => {
            latest[kind] = value
            listeners[kind]!.forEach((listener) => listener(value as never))
        }
        stage.stageTool = {
            onState: relay('state'),
            onBeat: relay('beat'),
            pair: (stageKey) => stage.callStage('pair', stageKey),
            chooseSession: (sessionId) =>
                void stage.callStage('chooseSession', sessionId),
        }
        void stage.callStage('ready')
    })
    await page.goto(STAGE_URL)

    const plugin = createSocket('udp4')

    return {
        /** A note as the band's plugin tells of it, begin and end. */
        async playNote() {
            for (let part = 0; part < 2 * DATAGRAMS_PER_PHASE; part += 1) {
                await new Promise<void>((resolve, reject) =>
                    plugin.send(Buffer.from([part]), port, HOST, (error) =>
                        error ? reject(error) : resolve()
                    )
                )
            }
        },
        close() {
            plugin.close()
            socket.close()
            feed?.close()
            controller.dispose()
        },
    }
}
