import { app, BrowserWindow, dialog, session } from 'electron'
import { join } from 'node:path'
import { APP_ORIGIN } from './app-protocol'

export function createStageWindow({
    shouldAskBeforeClosing,
    onProblem,
}: {
    shouldAskBeforeClosing: () => boolean
    onProblem: (where: string, error: unknown) => void
}): BrowserWindow {
    const window = new BrowserWindow({
        width: 1280,
        height: 720,
        minWidth: 640,
        minHeight: 360,
        title: 'Looney Stage',
        backgroundColor: '#162456',
        show: false,
        webPreferences: {
            preload: join(import.meta.dirname, '../preload/index.cjs'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            // The lyrics move on while another window is in front.
            backgroundThrottling: false,
        },
    })
    const { webContents } = window
    let mayClose = false

    session.defaultSession.setPermissionRequestHandler(
        (_, _permission, allow) => allow(false)
    )
    window.once('ready-to-show', () => window.show())
    webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    webContents.on('will-navigate', (event) => event.preventDefault())
    webContents.on('render-process-gone', (_event, { reason }) => {
        onProblem('screen', reason)
        window.reload()
    })
    webContents.on('preload-error', (_event, _path, error) =>
        onProblem('preload', error)
    )
    webContents.on('console-message', ({ level, message }) => {
        if (level === 'error') {
            onProblem('screen', message)
        }
    })
    window.on('unresponsive', () => onProblem('screen', 'unresponsive'))
    window.on('close', (event) => {
        if (mayClose || !shouldAskBeforeClosing()) {
            return
        }

        event.preventDefault()
        void dialog
            .showMessageBox(window, {
                type: 'warning',
                message: 'Close the stage screen?',
                detail: 'The session is still running.',
                buttons: ['Keep open', 'Close'],
                defaultId: 0,
                cancelId: 0,
            })
            .then(({ response }) => {
                if (response === 1) {
                    mayClose = true
                    app.quit()
                }
            })
    })

    const devServer = process.env.ELECTRON_RENDERER_URL

    void window.loadURL(
        !app.isPackaged && devServer ? devServer : `${APP_ORIGIN}/index.html`
    )

    return window
}
