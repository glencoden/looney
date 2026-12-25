import babel from '@rolldown/plugin-babel'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import type { UserConfig } from 'vite'

const inApp = (path: string) => resolve(import.meta.dirname, path)

/** The stage screen's page. By itself it opens in a browser, on a mock tool. */
export default {
    root: inApp('src/renderer'),
    build: {
        outDir: inApp('dist/renderer'),
        rollupOptions: { input: inApp('src/renderer/index.html') },
    },
    plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
} satisfies UserConfig
