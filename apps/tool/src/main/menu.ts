import {
    parseLog,
    SYNTHETIC_LOG_NAMES,
    syntheticLog,
    type SyntheticLogName,
    type ToolLogEntry,
} from '@looney/domain/stage'
import { dialog, Menu, shell, type BrowserWindow } from 'electron'
import { readFile } from 'node:fs/promises'
import { basename } from 'node:path'

const SPEEDS = [1, 4, 16]

const SYNTHETIC_LABELS: Record<SyntheticLogName, string> = {
    clean: 'Clean run',
    'lost-datagram': 'Lost datagram',
    'duplicate-datagram': 'Doubled datagram',
    burst: 'Burst',
}

export function buildMenu({
    window,
    logDirectory,
    startReplay,
    stopReplay,
    onProblem,
}: {
    window: BrowserWindow
    logDirectory: string
    startReplay: (title: string, entries: ToolLogEntry[], speed: number) => void
    stopReplay: () => void
    onProblem: (error: unknown) => void
}): Menu {
    let speed = SPEEDS[0]!

    async function replayFile() {
        const { filePaths } = await dialog.showOpenDialog(window, {
            defaultPath: logDirectory,
            filters: [{ name: 'Stage log', extensions: ['jsonl'] }],
        })
        const path = filePaths[0]

        if (path) {
            startReplay(
                basename(path),
                parseLog(await readFile(path, 'utf8')),
                speed
            )
        }
    }

    return Menu.buildFromTemplate([
        { role: 'appMenu' },
        { role: 'editMenu' },
        {
            label: 'View',
            submenu: [{ role: 'togglefullscreen' }, { role: 'reload' }],
        },
        {
            label: 'Developer',
            submenu: [
                {
                    label: 'Replay',
                    submenu: [
                        {
                            label: 'Open Log…',
                            click: () => void replayFile().catch(onProblem),
                        },
                        { type: 'separator' },
                        ...SYNTHETIC_LOG_NAMES.map((name) => ({
                            label: SYNTHETIC_LABELS[name],
                            click: () =>
                                startReplay(
                                    SYNTHETIC_LABELS[name],
                                    syntheticLog(name),
                                    speed
                                ),
                        })),
                        { type: 'separator' },
                        ...SPEEDS.map((option) => ({
                            label: `${option}× Speed`,
                            type: 'radio' as const,
                            checked: option === speed,
                            click: () => {
                                speed = option
                            },
                        })),
                    ],
                },
                { label: 'Stop Replay', click: stopReplay },
                { type: 'separator' },
                {
                    label: 'Show Logs in Finder',
                    click: () => void shell.openPath(logDirectory),
                },
                { role: 'toggleDevTools' },
            ],
        },
        { role: 'windowMenu' },
    ])
}
